const fs = require("fs");
const path = require("path");

class SystemPromptLoader {
    constructor() {
        this.voicePath = path.join(__dirname, "../config/system_prompt_voice.txt");
        this.originalPath = path.join(__dirname, "../config/system_prompt_original.txt");
    }

    loadVoicePrompt() {
        return fs.readFileSync(this.voicePath, "utf8");
    }

    loadOriginalPrompt() {
        return fs.readFileSync(this.originalPath, "utf8");
    }
}

module.exports = new SystemPromptLoader();
