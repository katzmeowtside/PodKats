const { joinVoiceChannel, VoiceConnectionStatus, entersState } = require("@discordjs/voice");

class VoiceJoinHandler {
    constructor(client) {
        this.client = client;
    }

    async join(channel) {
        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: channel.guild.id,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: false,
            selfMute: false,
        });

        try {
            await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
            return connection;
        } catch (error) {
            connection.destroy();
            throw error;
        }
    }
}

module.exports = VoiceJoinHandler;
