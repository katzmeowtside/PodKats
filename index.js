require("dotenv").config();
const { Client, GatewayIntentBits, Partials } = require("discord.js");
const TranscriptBuffer = require("./transcript/TranscriptBuffer");
const DeepgramStreamingHandler = require("./stt/DeepgramStreamingHandler");
const ElevenLabsPlaybackHandler = require("./tts/ElevenLabsPlaybackHandler");
const KatBotAI = require("./ai/KatBotAI");
const VoiceManager = require("./voice/VoiceManager");
const CommandManager = require("./commands/CommandManager");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Channel],
});

const config = {
    DISCORD_TOKEN: process.env.DISCORD_TOKEN,
    DEEPGRAM_API_KEY: process.env.DEEPGRAM_API_KEY,
    ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY,
    ELEVENLABS_VOICE_ID: process.env.ELEVENLABS_VOICE_ID,
    OWNER_ID: process.env.OWNER_ID,
    COMMAND_PREFIX: process.env.COMMAND_PREFIX || "!kat",
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    AI_MODEL: process.env.AI_MODEL,
};

const transcriptBuffer = new TranscriptBuffer(25);
const stt = new DeepgramStreamingHandler(config.DEEPGRAM_API_KEY);
const tts = new ElevenLabsPlaybackHandler(config.ELEVENLABS_API_KEY, config.ELEVENLABS_VOICE_ID);
const ai = new KatBotAI(config);
const voiceManager = new VoiceManager(client, stt, transcriptBuffer);

client.on("clientReady", () => {
    console.log(`Logged in as ${client.user.tag}!`);
    console.log(`Bot Identity: KatBot`);
});

client.on("messageCreate", async (message) => {
    if (message.author.bot) return;

    const prefix = config.COMMAND_PREFIX;
    
    // DM handling
    if (message.guild === null) {
        try {
            const response = await ai.generateResponse(message.content, false);
            return message.reply(response);
        } catch (err) {
            console.error(err);
            return message.reply("Can't talk right now.");
        }
    }

    // Command handling (Owner only)
    if (message.content.startsWith(prefix)) {
        if (message.author.id !== config.OWNER_ID) return;
        return CommandManager.handle(message, client, voiceManager, transcriptBuffer, ai, tts, config);
    }
});

client.login(config.DISCORD_TOKEN);