// src/routes/api.js
// FILE LOCATION: WHYC.../src/routes/api.js
//
// FIX: Original imported queryController for BOTH routes.
//      analyzeRepo logic belongs in analyzer.controller.js
//      askQuestion logic belongs in query.controller.js

const express = require('express');
const router = express.Router();

const analyzerController = require('../controllers/analyzer.controller');
const queryController    = require('../controllers/query.controller');

// POST /api/analyze
// Reads the last N commits from REPO_PATH, generates AI summaries,
// stores them as vector embeddings in ChromaDB.
router.post('/analyze', analyzerController.analyzeRepo);

// POST /api/query
// Body: { "query": "why was auth changed?" }
// Finds relevant commits via semantic search, returns AI answer.
router.post('/query', queryController.askQuestion);

module.exports = router;
