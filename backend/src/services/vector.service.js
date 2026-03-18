// src/services/vector.service.js
// FIX: pass embeddingFunction: null to getOrCreateCollection
// This tells ChromaDB "I will provide my own embeddings, don't load yours"

const { ChromaClient } = require('chromadb');

class VectorService {
    constructor() {
        this.client = new ChromaClient({
            path: process.env.CHROMA_URL || 'http://localhost:8000',
        });
        this.collection = null;
        this._initPromise = this._init();
    }

    async _init() {
        try {
            this.collection = await this.client.getOrCreateCollection({
                name: 'codebase_memory',
                // ── THE FIX ──────────────────────────────────────────────────
                // embeddingFunction: null tells ChromaDB you will always
                // supply your own embedding vectors. Without this, newer
                // versions of chromadb try to load @chroma-core/default-embed
                // and crash with "Cannot instantiate DefaultEmbeddingFunction"
                embeddingFunction: null,
                // ─────────────────────────────────────────────────────────────
                metadata: { 'hnsw:space': 'cosine' },
            });
            const count = await this.collection.count();
            console.log(`📦 ChromaDB ready — "codebase_memory" collection has ${count} documents`);
        } catch (err) {
            console.error('❌ Could not connect to ChromaDB:', err.message);
            console.error('   Run: docker start chromadb');
            throw err;
        }
    }

    async ensureReady() {
        await this._initPromise;
        if (!this.collection) throw new Error('ChromaDB not ready');
    }

    async addToMemory(item) {
        await this.ensureReady();

        const existing = await this.collection.get({ ids: [item.hash] });
        if (existing.ids.length > 0) {
            console.log(`   ↩ Skipping ${item.hash.slice(0, 7)} — already indexed`);
            return;
        }

        await this.collection.add({
            ids:        [item.hash],
            embeddings: [item.embedding],
            metadatas:  [item.metadata],
            documents:  [item.text],
        });
    }

    async findRelevantContext(queryEmbedding, topK = 3) {
        await this.ensureReady();

        const count = await this.collection.count();
        if (count === 0) return [];

        const nResults = Math.min(topK, count);

        const results = await this.collection.query({
            queryEmbeddings: [queryEmbedding],
            nResults:        nResults,
            include:         ['documents', 'metadatas', 'distances'],
        });

        return results.documents[0].map((doc, i) => ({
            text:     doc,
            hash:     results.ids[0][i],
            metadata: results.metadatas[0][i],
            distance: results.distances[0][i],
        }));
    }

    async clearMemory() {
        await this.ensureReady();
        await this.client.deleteCollection({ name: 'codebase_memory' });
        this._initPromise = this._init();
        await this._initPromise;
        console.log('🗑 ChromaDB collection cleared');
    }
}

module.exports = new VectorService();