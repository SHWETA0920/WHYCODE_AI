# WHYC Frontend

React + Vite + Tailwind UI for the Codebase Memory AI.

═══════════════════════════════════════════════════════
 WHERE THIS FOLDER LIVES (project layout)
═══════════════════════════════════════════════════════

  your-workspace/
  ├── whyc-backend/          ← your existing Express backend
  │   ├── index.js
  │   ├── package.json
  │   ├── .env
  │   └── src/
  │       ├── app.js
  │       ├── controllers/
  │       ├── routes/
  │       └── services/
  │
  └── Frontend/         ← THIS FOLDER (put it here)
      ├── index.html
      ├── package.json
      ├── vite.config.js
      ├── tailwind.config.js
      ├── postcss.config.js
      └── src/
          ├── main.jsx
          ├── App.jsx
          ├── index.css
          ├── components/
          │   ├── Navbar.jsx
          │   ├── AnalyzePanel.jsx
          │   ├── QueryPanel.jsx
          │   └── HistoryPage.jsx
          ├── hooks/
          │   ├── useAnalyze.js
          │   └── useQuery.js
          └── lib/
              └── api.js


═══════════════════════════════════════════════════════
 SETUP (3 steps)
═══════════════════════════════════════════════════════

1. Open a terminal in this folder (whyc-frontend/)

   npm install

2. Make sure your backend is running first:

   # In the backend folder:
   npm run dev
   # → Server on http://localhost:3000

3. Start the frontend:

   npm run dev
   # → Opens http://localhost:5173


═══════════════════════════════════════════════════════
 HOW TO USE
═══════════════════════════════════════════════════════

Step 1 — Analyze tab
  • Set how many commits to index (slider)
  • Click "Run Analysis"
  • Watch the live log as commits are indexed
  • Wait for the green success banner

Step 2 — Ask tab
  • Type any natural language question
  • Examples: "Why was the auth changed?"
             "What performance fixes were made?"
             "Why was the database schema updated?"
  • The AI searches your indexed commits and answers

Step 3 — History tab
  • See all questions you asked this session
  • Each question shows the answer + source commit hashes


═══════════════════════════════════════════════════════
 API CALLS MADE BY THIS FRONTEND
═══════════════════════════════════════════════════════

  GET  /               → health check (Navbar status dot)
  POST /api/analyze    → AnalyzePanel "Run Analysis" button
  POST /api/query      → QueryPanel "Ask" button

  All routed through Vite proxy → http://localhost:3000
  No CORS configuration needed in development.


═══════════════════════════════════════════════════════
 TROUBLESHOOTING
═══════════════════════════════════════════════════════

"Backend offline" red dot in navbar
  → Start backend: cd ../whyc-backend && npm run dev

"Analysis failed" error
  → Check backend terminal for the real error message
  → Common causes:
     - REPO_PATH not set in backend .env
     - ChromaDB not running (docker start chromadb)
     - Invalid OpenAI API key

"No results" when asking questions
  → Run Analyze first before using Ask
  → Make sure at least a few commits were indexed successfully

Blank white screen
  → Check browser console (F12) for errors
  → Make sure you ran npm install before npm run dev
