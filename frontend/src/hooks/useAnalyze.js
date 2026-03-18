// src/hooks/useAnalyze.js
// FIXES:
//  1. Changed "OpenAI" → "Gemini" in log text
//  2. Added console.log of raw API response so you can debug 0-indexed issue
//  3. Better result parsing — handles both old backend shape { message }
//     AND new backend shape { indexed, skipped, commits[] }
//  4. Shows the raw message if indexed count is missing

import { useState } from 'react';
import { analyzeRepo } from '../lib/api.js';

export function useAnalyze() {
  const [status,   setStatus]   = useState('idle');
  const [result,   setResult]   = useState(null);
  const [error,    setError]    = useState(null);
  const [progress, setProgress] = useState([]);

  async function run(limit = 10) {
    setStatus('idle');
    setError(null);
    setResult(null);
    setProgress([]);

    await new Promise(r => setTimeout(r, 50));

    setStatus('loading');
    addLog(`Starting analysis of last ${limit} commits…`);
    addLog('Reading git log from REPO_PATH…');
    addLog('Sending commits to Gemini for explanation…');  // ← FIX: was "OpenAI"

    try {
      const data = await analyzeRepo(limit);

      // DEBUG: log raw response so we can see exactly what backend returns
      console.log('[useAnalyze] Raw API response:', data);

      addLog('Storing embeddings in ChromaDB…');

      // FIX: handle both backend shapes
      // Old shape: { message: "Successfully indexed 3 commits." }
      // New shape: { message, indexed, skipped, commits[] }
      const indexedCount = data.indexed ?? data.commits?.length ?? null;
      const doneMsg = indexedCount !== null
        ? `✔ Done — ${indexedCount} commits indexed`
        : `✔ Done — ${data.message}`;

      addLog(doneMsg);
      setResult(data);
      setStatus('success');
    } catch (err) {
      console.error('[useAnalyze] Error:', err);
      addLog(`✘ Error: ${err.message}`);
      setError(err.message);
      setStatus('error');
    }
  }

  function addLog(line) {
    setProgress(prev => [...prev, { id: Date.now() + Math.random(), text: line }]);
  }

  function reset() {
    setStatus('idle');
    setResult(null);
    setError(null);
    setProgress([]);
  }

  return { run, reset, status, result, error, progress };
}
