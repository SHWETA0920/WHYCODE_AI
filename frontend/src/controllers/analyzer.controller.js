// src/controllers/analyzer.controller.js
// FIXES:
//  1. console.error(commitErr) — shows FULL error in terminal, not just message
//     This is how you see the real error when commits are skipped
//  2. Returns { indexed, skipped, commits[] } shape that frontend expects
//  3. Added limit query param support (?limit=20)

const gitService    = require('../services/git.service');
const llmService    = require('../services/llm.service');
const vectorService = require('../services/vector.service');

exports.analyzeRepo = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;

        console.log(`\n🔍 Starting repository analysis (last ${limit} commits)...`);
        console.log(`   Repo: ${process.env.REPO_PATH}\n`);

        const commits = await gitService.getCommits(limit);

        if (commits.length === 0) {
            return res.status(200).json({
                message: 'No commits found. Check that REPO_PATH in .env is correct.',
                indexed: 0,
                skipped: 0,
                commits: [],
            });
        }

        const results = [];
        let skipped = 0;

        for (const commit of commits) {
            try {
                console.log(`   Processing: ${commit.hash.slice(0, 7)} — ${commit.message.slice(0, 60)}`);

                // Step 1: Gemini explains the commit
                const summary = await llmService.generateExplanation(commit);

                // Step 2: Embed as RETRIEVAL_DOCUMENT (role matters for Gemini!)
                const embedding = await llmService.getEmbedding(summary, 'document');

                // Step 3: Store in ChromaDB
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
                // FIX: log the FULL error object so you can see exactly what went wrong
                // This is what shows in your terminal when commits are skipped
                console.error(`\n   ✘ FAILED for commit ${commit.hash.slice(0, 7)}:`);
                console.error(commitErr);  // full stack trace
                console.error(`   Message: ${commitErr.message}\n`);
                skipped++;
            }
        }

        console.log(`\n✅ Analysis complete. ${results.length} indexed, ${skipped} skipped.\n`);

        // FIX: return all three fields the frontend needs
        res.json({
            message: `Successfully indexed ${results.length} commits.`,
            indexed: results.length,
            skipped: skipped,
            commits: results,
        });

    } catch (error) {
        console.error('analyzeRepo top-level error:', error);
        res.status(500).json({ error: error.message });
    }
};
