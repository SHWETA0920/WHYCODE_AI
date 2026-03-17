// index.js
// FILE LOCATION: WHYC.../index.js  (root of project, same level as package.json)
// This is the true entry point. It loads app.js from src/

require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`
    ╔══════════════════════════════════════════╗
    ║       WHYC — Codebase Memory AI          ║
    ╚══════════════════════════════════════════╝
    ✅  Server running → http://localhost:${PORT}
    📂  Repo path     → ${process.env.REPO_PATH || '(not set in .env)'}
    🤖  LLM Model     → gpt-4o-mini
    📦  Vector DB     → ChromaDB (localhost:8000)

    Endpoints:
      POST http://localhost:${PORT}/api/analyze   ← index last 10 commits
      POST http://localhost:${PORT}/api/query     ← ask a question
    `);
});
