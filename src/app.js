// src/app.js
// FILE LOCATION: WHYC.../src/app.js
//
// FIX: Original called app.listen() here AND in index.js → double-listen error.
// Now app.js only configures Express and EXPORTS the app.
// index.js is the only place that calls app.listen().

require('dotenv').config();
const express = require('express');
const apiRoutes = require('./routes/api');

const app = express();

// ── Middleware ────────────────────────────────────────────
app.use(express.json());

// ── Routes ────────────────────────────────────────────────
app.use('/api', apiRoutes);

// ── Health check ──────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        status: 'online',
        message: 'Codebase Memory AI is running 🚀',
        endpoints: {
            analyze: 'POST /api/analyze',
            query:   'POST /api/query',
        }
    });
});

// ── Global error handler ──────────────────────────────────
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err.message);
    res.status(500).json({ error: err.message });
});

module.exports = app;
