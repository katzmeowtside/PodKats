class TranscriptBuffer {
    constructor(limit = 25) {
        this.limit = limit;
        this.buffer = [];
    }

    add(speaker, text) {
        const timestamp = new Date().toISOString();
        const entry = `[${timestamp}] ${speaker}: ${text}`;
        this.buffer.push(entry);

        if (this.buffer.length > this.limit) {
            this.buffer.shift();
        }
    }

    getTranscript() {
        return this.buffer.join('\n');
    }

    clear() {
        this.buffer = [];
    }
}

module.exports = TranscriptBuffer;
