const { GoogleGenAI } = require("@google/genai");
const promptLoader = require("./SystemPromptLoader");

class KatBotAI {
    constructor(config) {
        this.apiKey = config.GEMINI_API_KEY;
        this.modelName = config.AI_MODEL || "gemini-2.0-flash";
        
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
}

module.exports = KatBotAI;