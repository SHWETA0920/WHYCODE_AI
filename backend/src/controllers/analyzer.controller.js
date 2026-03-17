// src/controllers/analyzer.controller.js
// FILE LOCATION: WHYC.../src/controllers/analyzer.controller.js
//
// THIS FILE WAS EMPTY in your project — this is the complete implementation.
// Handles POST /api/analyze
// Pipeline: git log → AI explanation → embedding → store in ChromaDB

const gitService    = require('../services/git.service');
const llmService    = require('../services/llm.service');
const vectorService = require('../services/vector.service');

/**
 * POST /api/analyze
 *
 * Reads commits from the git repo at REPO_PATH,
 * generates an AI explanation for each one,
 * converts that explanation to a vector embedding,
 * and stores everything in ChromaDB.
 *
 * Query param: ?limit=10  (how many commits to index, default 10)
 */
exports.analyzeRepo = async (req, res) => {
    try {
        // Allow caller to override how many commits to index
        const limit = parseInt(req.query.limit) || 10;

        console.log(`\n🔍 Starting repository analysis (last ${limit} commits)...`);
        console.log(`   Repo: ${process.env.REPO_PATH}\n`);

        // Step 1: Read commits from git
        const commits = await gitService.getCommits(limit);

        if (commits.length === 0) {
            return res.status(200).json({
                message: 'No commits found. Check that REPO_PATH in .env is correct.',
                indexed: 0,
            });
        }

        const results = [];
        let skipped = 0;

        // Step 2: Process each commit
        for (const commit of commits) {
            try {
                console.log(`   Processing: ${commit.hash.slice(0, 7)} — ${commit.message.slice(0, 60)}`);

                // 2a. Ask OpenAI to explain the commit
                const summary = await llmService.generateExplanation(commit);

                // 2b. Convert explanation text → vector numbers
                const embedding = await llmService.getEmbedding(summary, "document");

                // 2c. Store in ChromaDB
                await vectorService.addToMemory({
                    hash:      commit.hash,
                    text:      summary,
                    embedding: embedding,
                    metadata: {
                        author:  commit.author,
                        date:    commit.date,
                        message: commit.message.slice(0, 200),
                    },
                });

                results.push({
                    hash:    commit.hash.slice(0, 7),
                    message: commit.message.slice(0, 80),
                    summary: summary.slice(0, 120) + '...',
                });

                console.log(`   ✔ Indexed: ${commit.hash.slice(0, 7)}`);

            } catch (commitErr) {
                // Don't abort the whole batch if one commit fails
                console.warn(`   ⚠ Skipped ${commit.hash.slice(0, 7)}: ${commitErr.message}`);
                skipped++;
            }
        }

        console.log(`\n✅ Analysis complete. ${results.length} indexed, ${skipped} skipped.\n`);

        res.json({
            message:  `Successfully indexed ${results.length} commits.`,
            indexed:  results.length,
            skipped:  skipped,
            commits:  results,
        });

    } catch (error) {
        console.error('analyzeRepo error:', error.message);
        res.status(500).json({ error: error.message });
    }
};
