// src/hooks/useAnalyze.js
// Manages state for the POST /api/analyze call.
// Tracks: idle → loading → success/error

import { useState } from 'react';
import { analyzeRepo } from '../lib/api.js';

export function useAnalyze() {
  const [status,   setStatus]   = useState('idle');   // idle | loading | success | error
  const [result,   setResult]   = useState(null);     // response from /api/analyze
  const [error,    setError]    = useState(null);
  const [progress, setProgress] = useState([]);       // log lines shown in the UI

  async function run(limit = 10) {
    setStatus('idle');
    setError(null);
    setResult(null);
    setProgress([]);

    // Small delay so state clears before loading starts
    await new Promise(r => setTimeout(r, 50));

    setStatus('loading');
    addLog(`Starting analysis of last ${limit} commits…`);
    addLog('Reading git log from REPO_PATH…');

    try {
      addLog('Sending commits to OpenAI for explanation…');
      const data = await analyzeRepo(limit);
      addLog('Storing embeddings in ChromaDB…');
      addLog(`✔ Done — ${data.indexed ?? data.message}`);
      setResult(data);
      setStatus('success');
    } catch (err) {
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
