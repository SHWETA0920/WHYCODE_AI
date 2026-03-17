// src/lib/api.js
// All API calls matched exactly to your backend routes:
//   POST /api/analyze  → analyzeRepo()
//   POST /api/query    → askQuestion()
//
// Vite proxy forwards /api → http://localhost:3000
// so no CORS issues in development.

const BASE = '/api';

async function post(path, body = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok) {
    // Backend sends { error: "..." } on failures
    throw new Error(data.error || `HTTP ${res.status}`);
  }

  return data;
}

/**
 * POST /api/analyze
 * Triggers backend to read git log, generate AI summaries,
 * and store them in ChromaDB.
 *
 * Returns: { message, indexed, skipped, commits[] }
 * (or just { message } from the original backend)
 */
export function analyzeRepo(limit = 10) {
  return post(`/analyze?limit=${limit}`);
}

/**
 * POST /api/query
 * Body: { query: string }
 *
 * Returns: { answer: string, sources: [{hash, score}] }
 */
export function askQuestion(query) {
  return post('/query', { query });
}

/**
 * GET / (health check)
 * Returns true if backend is reachable.
 */
export async function checkHealth() {
  try {
    const res = await fetch('/');
    return res.ok;
  } catch {
    return false;
  }
}
