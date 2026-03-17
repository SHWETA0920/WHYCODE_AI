// src/hooks/useQuery.js
// Manages state for the POST /api/query call.
// Keeps a history of all queries asked in the session.

import { useState } from 'react';
import { askQuestion } from '../lib/api.js';

export function useQuery() {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [history, setHistory] = useState([]);   // [{query, answer, sources, ts}]

  async function ask(query) {
    if (!query?.trim()) return;

    setLoading(true);
    setError(null);

    const entry = {
      id:      Date.now(),
      query:   query.trim(),
      answer:  null,
      sources: [],
      ts:      new Date(),
      loading: true,
      error:   null,
    };

    // Add placeholder immediately so UI feels instant
    setHistory(prev => [entry, ...prev]);

    try {
      const data = await askQuestion(query.trim());

      setHistory(prev => prev.map(h =>
        h.id === entry.id
          ? { ...h, answer: data.answer, sources: data.sources || [], loading: false }
          : h
      ));
    } catch (err) {
      setError(err.message);
      setHistory(prev => prev.map(h =>
        h.id === entry.id
          ? { ...h, error: err.message, loading: false }
          : h
      ));
    } finally {
      setLoading(false);
    }
  }

  function clearHistory() {
    setHistory([]);
    setError(null);
  }

  return { ask, loading, error, history, clearHistory };
}
