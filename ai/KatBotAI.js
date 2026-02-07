const { GoogleGenAI } = require("@google/genai");
const promptLoader = require("./SystemPromptLoader");

class KatBotAI {
    constructor(config, memoryManager) {
        this.apiKey = config.GEMINI_API_KEY;
        this.modelName = config.AI_MODEL || "gemini-2.0-flash";
        this.memoryManager = memoryManager;
        
        // Initialize the new @google/genai client
        this.client = new GoogleGenAI({
            apiKey: this.apiKey
        });
    }

    async generateResponse(transcript, isVoice = true) {
        const systemPrompt = isVoice ? promptLoader.loadVoicePrompt() : promptLoader.loadOriginalPrompt();
        
        const fullPrompt = `${systemPrompt}\n\nHere is the recent conversation transcript:\n\n${transcript}\n\nKatBot, please respond to the conversation.`;

        try {
            const response = await this.client.models.generateContent({
                model: this.modelName,
                contents: [{ role: 'user', parts: [{ text: fullPrompt }] }]
            });

            // The @google/genai SDK response structure
            return response.candidates[0].content.parts[0].text.trim();
        } catch (error) {
            console.error("Gemini (@google/genai) Error:", error);
            throw new Error(`AI Generation failed: ${error.message}`);
        }
    }

    async tellStory(memories, filter = null) {
        const systemPrompt = promptLoader.loadVoicePrompt();
        let relevantMemories = memories;
        let specificInstruction = "Tell a story based on your memories. Be conversational, natural, and engaging.";

        if (filter) {
            relevantMemories = memories.filter(m => m.content.toLowerCase().includes(filter.toLowerCase()));
            specificInstruction = `Tell me about the adventures of ${filter} with other people. Act like a narrator sharing tales of his experiences. Make it sound natural and conversational, like you're sharing legends or funny stories about him.`;
        }

        if (relevantMemories.length === 0) {
            return "I don't really have any memories about that to tell a story with.";
        }

        const memoriesList = relevantMemories.map(m => `- ${m.content}`).join("\n");
        const fullPrompt = `${systemPrompt}\n\n${specificInstruction}\n\nHere are the memories to use:\n${memoriesList}\n\nPlease tell the story now:`;

        try {
            const response = await this.client.models.generateContent({
                model: this.modelName,
                contents: [{ role: 'user', parts: [{ text: fullPrompt }] }]
            });
            return response.candidates[0].content.parts[0].text.trim();
        } catch (error) {
            console.error("Gemini Error in tellStory:", error);
            throw new Error(`Story generation failed: ${error.message}`);
        }
    }
}

module.exports = KatBotAI;