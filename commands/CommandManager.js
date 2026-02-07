module.exports = {
    async handle(message, client, voiceManager, transcriptBuffer, ai, tts, config, memoryManager) {
        const prefix = config.COMMAND_PREFIX;
        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        // Helper to send a message and delete it after a delay
        const ephemeralReply = async (content, delay = 10000) => {
            const msg = await message.reply(content);
            setTimeout(() => msg.delete().catch(() => {}), delay);
            return msg;
        };

        // Delete the command trigger message immediately
        if (message.guild) {
            message.delete().catch(() => {});
        }

        // Permission check for Co-host
        const isOwner = message.author.id === config.OWNER_ID;
        const memoryCommands = ["mn", "mn-memory", "ml", "m-e", "md"];
        
        if (!isOwner && !memoryCommands.includes(commandName)) {
            return ephemeralReply("You don't have permission to use that command, sorry.");
        }

        if (commandName === "j" || commandName === "join") {
            const channel = message.member?.voice.channel;
            if (channel) {
                await voiceManager.joinChannel(channel);
                return ephemeralReply("Joined voice channel. I'm listening... mrow.");
            } else {
                return ephemeralReply("Get in a voice channel first, dummy.");
            }
        }

        if (commandName === "l" || commandName === "leave") {
            voiceManager.leave();
            return ephemeralReply("Later.");
        }

        if (commandName === "mn-memory" || commandName === "mn") {
            if (args[0] === "new") args.shift();
            const content = args.join(" ");
            if (!content) return ephemeralReply("What should I remember?");
            memoryManager.addMemory(content);
            return ephemeralReply("Got it. I'll remember that.");
        }

        if (commandName === "ml") {
            const memories = memoryManager.getMemories();
            if (memories.length === 0) return ephemeralReply("I don't remember anything yet.");
            const list = memories.map((m, i) => `${i + 1}. ${m.content}`).join("\n");
            return ephemeralReply(`**My Memories:**\n${list}`, 20000); // Longer delay for lists
        }

        if (commandName === "m-e") {
            const memories = memoryManager.getMemories();
            if (memories.length === 0) return ephemeralReply("Nothing to edit.");
            
            const list = memories.map((m, i) => `${i + 1}. [${memoryManager.getKeywords(m.content)}]`).join("\n");
            const promptMsg = await message.channel.send(`**Select a memory to edit (number):**\n${list}`);

            const filter = m => m.author.id === message.author.id;
            try {
                const collected = await message.channel.awaitMessages({ filter, max: 1, time: 30000, errors: ['time'] });
                const selectionMsg = collected.first();
                const index = parseInt(selectionMsg.content) - 1;
                
                if (message.guild) selectionMsg.delete().catch(() => {});

                if (isNaN(index) || index < 0 || index >= memories.length) {
                    const failMsg = await message.channel.send("Invalid selection.");
                    setTimeout(() => {
                        promptMsg.delete().catch(() => {});
                        failMsg.delete().catch(() => {});
                    }, 5000);
                    return;
                }

                const editPrompt = await message.channel.send(`Selected: "${memories[index].content}"\n**Enter the new content for this memory:**`);
                const nextCollected = await message.channel.awaitMessages({ filter, max: 1, time: 60000, errors: ['time'] });
                const newContentMsg = nextCollected.first();
                const newContent = newContentMsg.content;

                if (message.guild) newContentMsg.delete().catch(() => {});

                memoryManager.updateMemory(index, newContent);
                const successMsg = await message.channel.send("Memory updated.");
                
                setTimeout(() => {
                    promptMsg.delete().catch(() => {});
                    editPrompt.delete().catch(() => {});
                    successMsg.delete().catch(() => {});
                }, 5000);
            } catch (err) {
                const timeoutMsg = await message.channel.send("Timed out or error selecting memory.");
                setTimeout(() => {
                    promptMsg.delete().catch(() => {});
                    timeoutMsg.delete().catch(() => {});
                }, 5000);
            }
            return;
        }

        if (commandName === "md") {
            const memories = memoryManager.getMemories();
            if (memories.length === 0) return ephemeralReply("Nothing to delete.");

            const list = memories.map((m, i) => `${i + 1}. [${memoryManager.getKeywords(m.content)}]`).join("\n");
            const promptMsg = await message.channel.send(`**Select a memory to delete (number):**\n${list}`);

            const filter = m => m.author.id === message.author.id;
            try {
                const collected = await message.channel.awaitMessages({ filter, max: 1, time: 30000, errors: ['time'] });
                const selectionMsg = collected.first();
                const index = parseInt(selectionMsg.content) - 1;

                if (message.guild) selectionMsg.delete().catch(() => {});

                if (isNaN(index) || index < 0 || index >= memories.length) {
                    const failMsg = await message.channel.send("Invalid selection.");
                    setTimeout(() => {
                        promptMsg.delete().catch(() => {});
                        failMsg.delete().catch(() => {});
                    }, 5000);
                    return;
                }

                memoryManager.deleteMemory(index);
                const successMsg = await message.channel.send("Memory deleted.");
                setTimeout(() => {
                    promptMsg.delete().catch(() => {});
                    successMsg.delete().catch(() => {});
                }, 5000);
            } catch (err) {
                const timeoutMsg = await message.channel.send("Timed out or error selecting memory.");
                setTimeout(() => {
                    promptMsg.delete().catch(() => {});
                    timeoutMsg.delete().catch(() => {});
                }, 5000);
            }
            return;
        }

        if (commandName === "vst" || commandName === "vss") {
            if (!voiceManager.connection) {
                return ephemeralReply("I need to be in a voice channel to tell a story.");
            }

            const filter = commandName === "vss" ? "SMILEY" : null;
            const memories = memoryManager.getMemories();

            try {
                const story = await ai.tellStory(memories, filter);
                
                // Voice delivery
                const audioResource = await tts.generateAudioResource(story);
                voiceManager.playAudio(audioResource);

                return ephemeralReply(`*Narrating memory...*`);
            } catch (err) {
                console.error(err);
                return ephemeralReply("I lost my train of thought.");
            }
        }

        if (commandName === "r" || commandName === "respond") {
            const transcript = transcriptBuffer.getTranscript();
            if (!transcript || transcript.trim().length === 0) {
                return ephemeralReply("Nobody's said anything worth responding to yet.");
            }

            try {
                const response = await ai.generateResponse(transcript, true);
                
                if (voiceManager.connection) {
                    const audioResource = await tts.generateAudioResource(response);
                    voiceManager.playAudio(audioResource);
                }

                return message.channel.send(response); // Normal response might not be ephemeral if it's the main interaction result
            } catch (err) {
                console.error(err);
                return ephemeralReply("My brain glitched. Try again.");
            }
        }
    }
};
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
