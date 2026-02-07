const { createClient, LiveTranscriptionEvents } = require("@deepgram/sdk");
const { EndBehaviorType } = require("@discordjs/voice");
const prism = require("prism-media");
const EventEmitter = require("events");
const fs = require("fs");
const path = require("path");

class DeepgramStreamingHandler extends EventEmitter {
    constructor(apiKey) {
        super();
        this.deepgram = createClient(apiKey);
        this.connections = new Map();
        this.logFile = path.join(process.cwd(), "transcripts.log");
    }

    logTranscript(username, transcript) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] ${username}: ${transcript}`;
        
        // Print to terminal
        console.log(`\x1b[36m${logEntry}\x1b[0m`); // Cyan color for transcripts

        // Log to file
        fs.appendFileSync(this.logFile, logEntry + "\n");
    }

    async listenToUser(receiver, userId, username, transcriptBuffer) {
        if (this.connections.has(userId)) return;

        console.log(`Starting to listen to ${username} (${userId})`);

        const dgConnection = this.deepgram.listen.live({
            model: "nova-2-conversationalai",
            language: "en-US",
            smart_format: true,
            interim_results: false,
            encoding: "linear16",
            sample_rate: 48000,
            channels: 1,
        });

        dgConnection.on(LiveTranscriptionEvents.Open, () => {
            console.log(`Deepgram connection opened for ${username}`);

            const audioStream = receiver.subscribe(userId, {
                end: {
                    behavior: EndBehaviorType.AfterInactivity,
                    duration: 1000,
                },
            });

            const opusDecoder = new prism.opus.Decoder({
                rate: 48000,
                channels: 1,
                frameSize: 960,
            });

            audioStream.pipe(opusDecoder).on("data", (chunk) => {
                if (dgConnection.getReadyState() === 1) {
                    dgConnection.send(chunk);
                }
            });

            audioStream.on("end", () => {
                console.log(`Audio stream ended for ${username}`);
                dgConnection.finish();
                this.connections.delete(userId);
            });
        });

        dgConnection.on(LiveTranscriptionEvents.Transcript, (data) => {
            const transcript = data.channel.alternatives[0].transcript;
            if (transcript && transcript.trim().length > 0) {
                transcriptBuffer.add(username, transcript);
                this.logTranscript(username, transcript);
                this.emit("transcript", { username, transcript });
            }
        });

        dgConnection.on(LiveTranscriptionEvents.Error, (err) => {
            console.error(`Deepgram error for ${username}:`, err);
        });

        dgConnection.on(LiveTranscriptionEvents.Close, () => {
            console.log(`Deepgram connection closed for ${username}`);
            this.connections.delete(userId);
        });

        this.connections.set(userId, dgConnection);
    }

    stopListening(userId) {
        const conn = this.connections.get(userId);
        if (conn) {
            conn.finish();
            this.connections.delete(userId);
        }
    }
}

module.exports = DeepgramStreamingHandler;
