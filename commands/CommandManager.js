module.exports = {
    async handle(message, client, voiceManager, transcriptBuffer, ai, tts, config) {
        const prefix = config.COMMAND_PREFIX;
        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        if (commandName === "j" || commandName === "join") {
            const channel = message.member?.voice.channel;
            if (channel) {
                await voiceManager.joinChannel(channel);
                return message.reply("Joined voice channel. I'm listening... mrow.");
            } else {
                return message.reply("Get in a voice channel first, dummy.");
            }
        }

        if (commandName === "l" || commandName === "leave") {
            voiceManager.leave();
            return message.reply("Later.");
        }

        if (commandName === "r" || commandName === "respond") {
            const transcript = transcriptBuffer.getTranscript();
            if (!transcript || transcript.trim().length === 0) {
                return message.reply("Nobody's said anything worth responding to yet.");
            }

            try {
                // Show typing or some feedback
                const response = await ai.generateResponse(transcript, true);
                
                // Voice delivery
                if (voiceManager.connection) {
                    const audioResource = await tts.generateAudioResource(response);
                    voiceManager.playAudio(audioResource);
                }

                // Text delivery
                return message.channel.send(response);
            } catch (err) {
                console.error(err);
                return message.reply("My brain glitched. Try again.");
            }
        }
    }
};
