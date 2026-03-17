// src/services/git.service.js
// FILE LOCATION: WHYC.../src/services/git.service.js
//
// THIS FILE WAS MISSING from your project entirely.
// query.controller.js does:  require('../services/git.service')
// Without this file the server crashes immediately on startup.
//
// Reads real git history from the repo at process.env.REPO_PATH

const simpleGit = require('simple-git');
const path      = require('path');

class GitService {

    /**
     * Returns the last `limit` commits from the repo at REPO_PATH.
     * Each commit includes: hash, message, author, date, diff
     *
     * @param {number} limit - How many commits to fetch (default 10)
     * @returns {Array<Object>}
     */
    async getCommits(limit = 10) {
        const repoPath = process.env.REPO_PATH;

        if (!repoPath) {
            throw new Error('REPO_PATH is not set in your .env file. Add the absolute path to your git repo.');
        }

        const resolvedPath = path.resolve(repoPath);
        const git = simpleGit(resolvedPath);

        // Verify it's a real git repo
        const isRepo = await git.checkIsRepo();
        if (!isRepo) {
            throw new Error(`REPO_PATH "${resolvedPath}" is not a git repository. Check your .env file.`);
        }

        // Fetch the git log
        const log = await git.log([
            `--max-count=${limit}`,
            '--no-merges',           // skip merge commits — rarely useful
        ]);

        const commits = [];

        for (const entry of log.all) {
            try {
                // Get the diff for this specific commit
                const diff = await this._getDiff(git, entry.hash);

                commits.push({
                    hash:    entry.hash,
                    message: entry.message.trim(),
                    author:  `${entry.author_name} <${entry.author_email}>`,
                    date:    entry.date,
                    diff:    diff,
                });
            } catch (err) {
                // Log warning but don't abort the whole batch
                console.warn(`  ⚠ Could not get diff for ${entry.hash.slice(0, 7)}: ${err.message}`);
                commits.push({
                    hash:    entry.hash,
                    message: entry.message.trim(),
                    author:  `${entry.author_name} <${entry.author_email}>`,
                    date:    entry.date,
                    diff:    '(diff unavailable)',
                });
            }
        }

        return commits;
    }

    /**
     * Get the unified diff for a single commit.
     * Only looks at source code files — ignores binaries, lock files, etc.
     */
    async _getDiff(git, hash) {
        const raw = await git.show([
            hash,
            '--unified=2',      // 2 lines of context (less than default 3 = smaller prompt)
            '--no-color',
            '--',
            // Only these file types — avoids huge package-lock.json diffs
            '*.js', '*.ts', '*.jsx', '*.tsx',
            '*.py', '*.go', '*.java', '*.rb',
            '*.php', '*.cs', '*.cpp', '*.c',
            '*.rs', '*.swift', '*.kt',
            '*.json', '*.yaml', '*.yml',
            '*.sql', '*.sh', '*.env.example',
        ]);

        // Hard cap at 3000 chars so we don't blow up the OpenAI context window
        if (raw.length > 3000) {
            return raw.slice(0, 3000) + '\n\n[diff truncated]';
        }
        return raw || '(no source file changes)';
    }
}

module.exports = new GitService();
