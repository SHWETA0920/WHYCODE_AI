// src/services/llm.service.js
// FILE LOCATION: WHYC.../src/services/llm.service.js
//
// Your original file was correct. This version adds:
//  - Error handling for API key missing
//  - Slightly improved prompts
//  - No other changes — same methods, same OpenAI calls

const OpenAI = require('openai');

// Crash early with a clear message if the key is missing
if (!process.env.OPENAI_API_KEY) {
    console.error('\n❌ OPENAI_API_KEY is not set in your .env file.');
    console.error('   Get a key at: https://platform.openai.com/api-keys\n');
    process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

class LLMService {

    /**
     * Ask GPT to explain what changed in a commit and why.
     * Called once per commit during /api/analyze
     */
    async generateExplanation(commit) {
        const prompt = `You are a senior software engineer reviewing a git commit.
Explain in exactly 2 sentences:
1. WHAT changed in the code
2. WHY this change was likely made (the problem it solves)

Commit message: ${commit.message}
Code diff:
${commit.diff.substring(0, 2000)}`;

        const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 200,
            temperature: 0.3,   // low temperature = more factual, less creative
        });

        return response.choices[0].message.content.trim();
    }

    /**
     * Convert any text into a vector embedding array.
     * Used for both storing commits and searching queries.
     */
    async getEmbedding(text) {
        const response = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: text,
        });
        return response.data[0].embedding;
    }

    /**
     * Answer a user question using commit summaries as context.
     * This is the RAG (Retrieval-Augmented Generation) step.
     */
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

        const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 400,
            temperature: 0.2,
        });

        return response.choices[0].message.content.trim();
    }
}

module.exports = new LLMService();
