// src/services/llm.service.js
// ROOT CAUSE: gemini-2.0-flash and gemini-2.5-flash only have 20 req/day free
// FIX: use gemini-2.5-flash-lite (1000 req/day free) as primary model
// All model names from YOUR actual model list output above

const { GoogleGenAI } = require("@google/genai");

if (!process.env.GEMINI_API_KEY) {
    console.error('\n❌ GEMINI_API_KEY is not set in your .env file.');
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Models from YOUR available list, ordered by free quota (highest first)
// gemini-2.5-flash-lite = 1000 req/day  ← use this first
// gemini-2.5-flash      = 250 req/day   ← fallback
// gemini-2.0-flash-lite = separate pool ← fallback
// gemini-2.0-flash      = 20 req/day    ← last resort
const GENERATE_MODELS = [
    "gemini-2.5-flash-lite",   // 1000 req/day — highest free quota
    "gemini-2.5-flash",        // 250 req/day
    "gemini-2.0-flash-lite",   // separate quota pool
    "gemini-2.0-flash",        // 20 req/day — last resort
];

async function generateWithFallback(contents) {
    let lastError;
    for (const model of GENERATE_MODELS) {
        try {
            console.log(`   🤖 Trying: ${model}`);
            const response = await ai.models.generateContent({ model, contents });
            console.log(`   ✔ Success with: ${model}`);
            return response.text.trim();
        } catch (err) {
            // Skip to next model on quota (429) or not found (404)
            if (err.status === 429 || err.status === 404) {
                console.warn(`   ⚠ ${model} → ${err.status === 429 ? 'quota exhausted' : 'not found'}, trying next…`);
                lastError = err;
                continue;
            }
            throw err; // surface real errors immediately
        }
    }
    throw new Error(
        `All models exhausted. Wait until midnight Pacific Time for quota reset.\n` +
        `Or add billing at https://aistudio.google.com/ (costs pennies for small projects).\n` +
        `Last error: ${lastError?.message}`
    );
}

class LLMService {

    async generateExplanation(commit) {
        return generateWithFallback(
`You are a senior software engineer reviewing a git commit.
Explain in exactly 2 sentences:
1. WHAT changed in the code
2. WHY this change was likely made

Commit message: ${commit.message}
Code diff: ${commit.diff.substring(0, 2000)}`
        );
    }

    async getEmbedding(text, role = "document") {
        // Embedding model has its own separate quota — not affected by flash limits
        const response = await ai.models.embedContent({
            model: "gemini-embedding-001",
            contents: text,
            config: {
                taskType: role === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT"
            },
        });
        return response.embeddings[0].values;
    }

    async answerWithContext(query, context) {
        return generateWithFallback(
`You are a Senior Software Engineer helping a developer understand their codebase.
Use ONLY the commit context below. If not enough info, say "I don't see that in the recent history."

=== COMMIT CONTEXT ===
${context}
=== END CONTEXT ===

Question: ${query}
Answer concisely. Reference commit hashes when relevant.`
        );
    }
}

module.exports = new LLMService();