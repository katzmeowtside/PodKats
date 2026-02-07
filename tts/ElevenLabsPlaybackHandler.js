const fetch = require("node-fetch");
const { createAudioResource, StreamType } = require("@discordjs/voice");
const { Readable } = require("stream");

class ElevenLabsPlaybackHandler {
    constructor(apiKey, voiceId) {
        this.apiKey = apiKey;
        this.voiceId = voiceId;
        this.url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`;
    }

    async generateAudioResource(text) {
        const response = await fetch(this.url, {
            method: "POST",
            headers: {
                "xi-api-key": this.apiKey,
                "Content-Type": "application/json",
                accept: "audio/mpeg",
            },
            body: JSON.stringify({
                text: text,
                model_id: "eleven_monolingual_v1",
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.75,
                },
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`ElevenLabs API error: ${response.status} ${errorText}`);
        }

        // Convert the response body (ReadableStream) to a Node.js Readable stream
        // node-fetch returns a Node.js Readable stream already.
        
        return createAudioResource(response.body, {
            inputType: StreamType.Arbitrary,
        });
    }
}

module.exports = ElevenLabsPlaybackHandler;
