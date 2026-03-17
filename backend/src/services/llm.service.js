// llm.service.js
// FIXES:
//   1. Switched from @google/generative-ai  →  @google/genai  (new SDK)
//   2. Switched embedding model from text-embedding-004  →  gemini-embedding-001
//   3. Fixed embedding API call shape to match new SDK
//   4. Added taskType hints for better RAG accuracy

const { GoogleGenAI } = require("@google/genai");

if (!process.env.GEMINI_API_KEY) {
    console.error('\n❌ GEMINI_API_KEY is not set in your .env file.');
    console.error('   Get a free key at: https://aistudio.google.com/\n');
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

class LLMService {

    // ── /api/analyze ─────────────────────────────────────────────────
    async generateExplanation(commit) {
        const prompt = `You are a senior software engineer reviewing a git commit.
Explain in exactly 2 sentences:
1. WHAT changed in the code
2. WHY this change was likely made (the problem it solves)

Commit message: ${commit.message}
Code diff:
${commit.diff.substring(0, 2000)}`;

        const response = await ai.models.generateContent({
            model: "gemini-1.5-flash",
            contents: prompt,
        });

        return response.text.trim();
    }

    // ── Used for both indexing commits AND embedding user queries ─────
    async getEmbedding(text, role = "document") {
        // role = "document" when storing commits
        // role = "query"    when embedding the user's question
        const taskType = role === "query"
            ? "RETRIEVAL_QUERY"
            : "RETRIEVAL_DOCUMENT";

        const response = await ai.models.embedContent({
            model: "gemini-embedding-001",   // ← THE FIX
            contents: text,
            config: { taskType },
        });

        // New SDK returns response.embeddings[0].values
        return response.embeddings[0].values;
    }

    // ── /api/query (RAG step) ─────────────────────────────────────────
    async answerWithContext(query, context) {
        const prompt = `You are a Senior Software Engineer helping a developer understand their codebase history.

Use ONLY the following commit context to answer the question.
If the context does not contain enough information, say exactly:
"I don't see that in the recent history."

=== COMMIT CONTEXT ===
${context}
=== END CONTEXT ===

Question: ${query}

Answer concisely in plain English. Reference specific commit hashes when relevant.`;

        const response = await ai.models.generateContent({
            model: "gemini-1.5-flash",
            contents: prompt,
        });

        return response.text.trim();
    }
}

module.exports = new LLMService();