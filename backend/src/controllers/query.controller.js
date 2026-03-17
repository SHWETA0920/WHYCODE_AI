// src/controllers/query.controller.js

const llmService    = require('../services/llm.service');
const vectorService = require('../services/vector.service');

/**
 * POST /api/query
 * Body: { "query": "why was the auth middleware changed?" }
 *
 * RAG pipeline:
 *  1. Embed the user's question  (taskType: RETRIEVAL_QUERY)
 *  2. Find the 3 most similar commit summaries in ChromaDB
 *  3. Pass those summaries as context to Gemini
 *  4. Return the final natural-language answer
 */
exports.askQuestion = async (req, res) => {
    try {
        const { query } = req.body;

        if (!query || typeof query !== 'string' || query.trim() === '') {
            return res.status(400).json({ error: 'query field is required in the request body' });
        }

        console.log(`\n💬 Query received: "${query}"`);

        // Step 1: Embed the question as a RETRIEVAL_QUERY
        // ── THIS IS THE FIX ──────────────────────────────────────────
        // Pass "query" as the second argument so llm.service uses
        // taskType: RETRIEVAL_QUERY instead of RETRIEVAL_DOCUMENT.
        // Gemini embedding accuracy drops significantly if you use the
        // wrong task type — documents and queries need different optimisation.
        const queryVector = await llmService.getEmbedding(query.trim(), "query");
        // ─────────────────────────────────────────────────────────────

        // Step 2: Find top 3 most relevant commits from ChromaDB
        const matches = await vectorService.findRelevantContext(queryVector, 3);

        if (matches.length === 0) {
            return res.json({
                answer: "I don't have any indexed commits to search through yet. Please call POST /api/analyze first.",
                sources: [],
            });
        }

        // Step 3: Build a context string for Gemini
        const context = matches
            .map((m, i) => `[${i + 1}] Commit ${m.hash.slice(0, 7)} (${m.metadata?.date || 'unknown date'})\n${m.text}`)
            .join('\n\n');

        console.log(`   Found ${matches.length} relevant commits`);

        // Step 4: Ask Gemini to answer using the context
        const finalAnswer = await llmService.answerWithContext(query, context);

        console.log(`   ✔ Answer generated\n`);

        res.json({
            answer: finalAnswer,
            sources: matches.map(m => ({
                hash:      m.hash.slice(0, 7),
                message:   m.metadata?.message || '',
                author:    m.metadata?.author || '',
                date:      m.metadata?.date || '',
                relevance: m.distance !== undefined
                    ? `${Math.round((1 - m.distance) * 100)}%`
                    : 'n/a',
            })),
        });

    } catch (error) {
        console.error('askQuestion error:', error.message);
        res.status(500).json({ error: error.message });
    }
};