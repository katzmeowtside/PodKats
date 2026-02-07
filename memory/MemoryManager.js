const fs = require('fs');
const path = require('path');

class MemoryManager {
    constructor() {
        this.filePath = path.join(__dirname, '..', 'memories.json');
        this.memories = this.loadMemories();
    }

    loadMemories() {
        try {
            if (fs.existsSync(this.filePath)) {
                const data = fs.readFileSync(this.filePath, 'utf8');
                return JSON.parse(data);
            }
        } catch (error) {
            console.error("Error loading memories:", error);
        }
        return [];
    }

    saveMemories() {
        try {
            fs.writeFileSync(this.filePath, JSON.stringify(this.memories, null, 2), 'utf8');
        } catch (error) {
            console.error("Error saving memories:", error);
        }
    }

    addMemory(content) {
        const memory = {
            id: Date.now(),
            content: content,
            timestamp: new Date().toISOString()
        };
        this.memories.push(memory);
        this.saveMemories();
        return memory;
    }

    getMemories() {
        return this.memories;
    }

    updateMemory(index, content) {
        if (index >= 0 && index < this.memories.length) {
            this.memories[index].content = content;
            this.memories[index].timestamp = new Date().toISOString();
            this.saveMemories();
            return true;
        }
        return false;
    }

    deleteMemory(index) {
        if (index >= 0 && index < this.memories.length) {
            this.memories.splice(index, 1);
            this.saveMemories();
            return true;
        }
        return false;
    }

    getKeywords(content) {
        // Simple keyword extraction: take the first few words or significant ones
        return content.split(/\s+/).slice(0, 5).join(' ') + (content.split(/\s+/).length > 5 ? '...' : '');
    }
}

module.exports = new MemoryManager();
