// src/components/QueryPanel.jsx
// Calls POST /api/query and renders the AI answer + source commits.
// Accepts queryState prop from App.jsx so history persists across tab switches.

import { useState, useRef, useEffect } from 'react';
import { useQuery } from '../hooks/useQuery.js';

const EXAMPLE_QUESTIONS = [
  'Why was the auth system changed?',
  'What performance improvements were made recently?',
  'What security-related commits exist?',
  'Why was the database schema modified?',
  'What bugs were fixed in the last few commits?',
];

export default function QueryPanel({ queryState }) {
  const [input, setInput] = useState('');
  const localState = useQuery();
  const { ask, loading, history, clearHistory } = queryState || localState;
  const inputRef  = useRef(null);
  const bottomRef = useRef(null);

  // Focus input on mount
  useEffect(() => { inputRef.current?.focus(); }, []);

  // Scroll to latest answer
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    ask(input.trim());
    setInput('');
  }

  function useExample(q) {
    setInput(q);
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Ask Your Codebase</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Natural language questions about your git history (RAG — powered by your indexed commits)
          </p>
        </div>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors px-2 py-1 rounded hover:bg-gray-800"
          >
            Clear history
          </button>
        )}
      </div>

      {/* ── Chat / results area ── */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">

        {/* Empty state */}
        {history.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-6 animate-fade-in">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/30 flex items-center justify-center text-2xl mx-auto mb-3">
                💬
              </div>
              <p className="text-gray-300 font-medium">Ask anything about your git history</p>
              <p className="text-sm text-gray-600 mt-1">
                Make sure you've run <span className="text-violet-400 font-mono text-xs">Analyze</span> first
              </p>
            </div>

            {/* Example questions */}
            <div className="w-full max-w-lg space-y-2">
              <p className="text-xs text-gray-600 uppercase tracking-wider mb-3">Example questions</p>
              {EXAMPLE_QUESTIONS.map(q => (
                <button
                  key={q}
                  onClick={() => useExample(q)}
                  className="w-full text-left text-sm text-gray-400 hover:text-white px-4 py-2.5 rounded-lg border border-gray-800 hover:border-gray-600 bg-gray-900/40 hover:bg-gray-800/60 transition-all"
                >
                  <span className="text-violet-500 mr-2">→</span>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* History items — newest first */}
        {[...history].reverse().map(item => (
          <HistoryItem key={item.id} item={item} />
        ))}

        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ── */}
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex items-center gap-3 card px-4 py-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Why was the login function changed?"
            disabled={loading}
            className="flex-1 bg-transparent text-sm text-gray-100 placeholder-gray-600 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex-shrink-0 px-4 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            {loading ? <Spinner /> : <span>Ask</span>}
          </button>
        </div>
        <p className="text-xs text-gray-700 mt-1.5 text-center">
          Searches indexed commits via semantic similarity · Results from POST /api/query
        </p>
      </form>
    </div>
  );
}

// ── Single history item (question + answer + sources) ──────────────
function HistoryItem({ item }) {
  const [showSources, setShowSources] = useState(false);

  return (
    <div className="space-y-3 animate-slide-up">
      {/* Question bubble */}
      <div className="flex justify-end">
        <div className="max-w-[80%] bg-violet-600/20 border border-violet-500/30 rounded-2xl rounded-tr-sm px-4 py-2.5">
          <p className="text-sm text-violet-100">{item.query}</p>
          <p className="text-xs text-violet-400/50 mt-1">
            {item.ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>

      {/* Answer bubble */}
      <div className="flex justify-start">
        <div className="max-w-[90%] space-y-3">
          <div className="card px-4 py-3">
            {item.loading ? (
              <div className="space-y-2">
                <div className="skeleton h-3 w-3/4" />
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-3 w-5/6" />
              </div>
            ) : item.error ? (
              <div>
                <p className="text-sm text-red-400 font-medium">Error</p>
                <p className="text-xs text-red-300/70 font-mono mt-1">{item.error}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">
                {item.answer}
              </p>
            )}
          </div>

          {/* Sources toggle */}
          {!item.loading && !item.error && item.sources?.length > 0 && (
            <div>
              <button
                onClick={() => setShowSources(v => !v)}
                className="text-xs text-gray-600 hover:text-gray-400 transition-colors flex items-center gap-1 px-2"
              >
                <span className="font-mono">{showSources ? '▼' : '▶'}</span>
                {item.sources.length} source commit{item.sources.length !== 1 ? 's' : ''}
              </button>

              {showSources && (
                <div className="mt-2 space-y-2 animate-slide-up">
                  {item.sources.map((src, i) => (
                    <SourceCard key={i} source={src} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Source commit card ─────────────────────────────────────────────
function SourceCard({ source }) {
  // Relevance: backend sends either `score` or `relevance` string
  const relevance = source.relevance ?? (
    source.score != null ? `${Math.round(source.score * 100)}%` : null
  );

  return (
    <div className="card px-3 py-2.5 flex items-start gap-3">
      <code className="text-xs font-mono text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5">
        {source.hash?.slice(0, 7) ?? source.hash}
      </code>
      <div className="min-w-0 flex-1">
        {source.message && (
          <p className="text-xs text-gray-300 truncate">{source.message}</p>
        )}
        <div className="flex items-center gap-3 mt-0.5">
          {source.author && (
            <span className="text-xs text-gray-600">{source.author?.split('<')[0].trim()}</span>
          )}
          {source.date && (
            <span className="text-xs text-gray-700">
              {new Date(source.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
      </div>
      {relevance && (
        <span className="text-xs font-mono text-emerald-400 flex-shrink-0">{relevance}</span>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  );
}
