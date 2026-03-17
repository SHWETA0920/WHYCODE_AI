// src/services/vector.service.js
// FILE LOCATION: WHYC.../src/services/vector.service.js
//
// FIX 1: Original constructor called this.init() synchronously but init() is async.
//         If any route hits before init() resolves, this.collection is null → crash.
//         Fixed: addToMemory() and findRelevantContext() now call ensureReady() first.
//
// FIX 2: Original findRelevantContext() didn't return the distance value.
//         query.controller.js needs it to show relevance %. Now included.
//
// FIX 3: addToMemory() now checks for duplicate IDs before inserting.
//         Re-analyzing the same repo twice used to crash with "ID already exists".

const { ChromaClient } = require('chromadb');

class VectorService {
    constructor() {
        // Point to local ChromaDB Docker container
        this.client = new ChromaClient({
            path: process.env.CHROMA_URL || 'http://localhost:8000',
        });
        this.collection = null;

        // Kick off init — but don't block constructor
        this._initPromise = this._init();
    }

    async _init() {
        try {
            this.collection = await this.client.getOrCreateCollection({
                name: 'codebase_memory',
                metadata: { 'hnsw:space': 'cosine' },  // cosine similarity for text
            });
            const count = await this.collection.count();
            console.log(`📦 ChromaDB ready — "codebase_memory" collection has ${count} documents`);
        } catch (err) {
            console.error('❌ Could not connect to ChromaDB:', err.message);
            console.error('   Make sure Docker is running and ChromaDB is started:');
            console.error('   docker run -d --name chromadb -p 8000:8000 chromadb/chroma:latest\n');
            throw err;
        }
    }

    /**
     * Wait for init() to finish before any DB operation.
     * Prevents "collection is null" crashes on first request.
     */
    async ensureReady() {
        await this._initPromise;
        if (!this.collection) {
            throw new Error('ChromaDB collection is not available. Check Docker is running.');
        }
    }

    /**
     * Store a commit summary as a vector embedding in ChromaDB.
     * Skips duplicates automatically (same commit hash = same ID).
     */
    async addToMemory(item) {
        await this.ensureReady();

        // Check if this commit hash is already indexed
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

    /**
     * Find the topK most similar commit summaries for a given query vector.
     * Returns results sorted by relevance (closest first).
     */
    async findRelevantContext(queryEmbedding, topK = 3) {
        await this.ensureReady();

        const count = await this.collection.count();
        if (count === 0) {
            return [];   // nothing indexed yet
        }

        // Can't ask for more results than exist
        const nResults = Math.min(topK, count);

        const results = await this.collection.query({
            queryEmbeddings: [queryEmbedding],
            nResults:        nResults,
            include:         ['documents', 'metadatas', 'distances'],
        });

        // Zip parallel arrays into objects
        return results.documents[0].map((doc, i) => ({
            text:     doc,
            hash:     results.ids[0][i],
            metadata: results.metadatas[0][i],
            distance: results.distances[0][i],  // FIX: was missing, needed for relevance %
        }));
    }

    /**
     * Delete all documents from the collection.
     * Useful if you want to re-index from scratch.
     */
    async clearMemory() {
        await this.ensureReady();
        await this.client.deleteCollection({ name: 'codebase_memory' });
        this._initPromise = this._init();  // re-create the collection
        await this._initPromise;
        console.log('🗑 ChromaDB collection cleared and recreated');
    }
}

module.exports = new VectorService();
