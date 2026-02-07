const { createAudioPlayer, NoSubscriberBehavior } = require("@discordjs/voice");
const VoiceJoinHandler = require("./VoiceJoinHandler");
const AudioReceivePipeline = require("./AudioReceivePipeline");

class VoiceManager {
    constructor(client, stt, transcriptBuffer) {
        this.client = client;
        this.stt = stt;
        this.transcriptBuffer = transcriptBuffer;
        this.joinHandler = new VoiceJoinHandler(client);
        this.receivePipeline = new AudioReceivePipeline(client, stt, transcriptBuffer);
        this.connection = null;
        this.player = createAudioPlayer({
            behaviors: {
                noSubscriber: NoSubscriberBehavior.Play,
            },
        });
    }

    async joinChannel(channel) {
        this.connection = await this.joinHandler.join(channel);
        this.connection.subscribe(this.player);
        this.receivePipeline.setup(this.connection);
        return this.connection;
    }

    playAudio(resource) {
        if (this.player) {
            this.player.play(resource);
        }
    }

    leave() {
        if (this.connection) {
            this.connection.destroy();
            this.connection = null;
        }
    }
}

module.exports = VoiceManager;