// src/components/AnalyzePanel.jsx
// FIXES:
//  1. "GPT explains diff" → "Gemini explains diff" in pipeline steps
//  2. "Each commit = 1 OpenAI API call" → Gemini free tier note
//  3. StatCard now handles old backend shape { message } with no indexed/commits fields
//  4. Shows raw backend message if structured data is missing
//  5. Commits list renders even when result.commits is missing (old backend)

import { useState, useEffect, useRef } from 'react';
import { useAnalyze } from '../hooks/useAnalyze.js';

export default function AnalyzePanel() {
  const [limit, setLimit] = useState(10);
  const { run, reset, status, result, error, progress } = useAnalyze();
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [progress]);

  const isLoading = status === 'loading';
  const isDone    = status === 'success';
  const isError   = status === 'error';

  // FIX: derive counts from whichever backend shape we received
  const indexedCount = result?.indexed ?? result?.commits?.length ?? null;
  const skippedCount = result?.skipped ?? 0;
  const commitsList  = result?.commits ?? [];

  // If old backend returned just a message string, parse the number out of it
  // e.g. "Successfully indexed 3 commits." → 3
  const parsedFromMessage = (() => {
    if (indexedCount !== null) return null;
    const m = result?.message?.match(/(\d+)\s+commit/i);
    return m ? parseInt(m[1]) : null;
  })();

  const displayIndexed = indexedCount ?? parsedFromMessage ?? (isDone ? '✔' : '–');
  const displayCommits = commitsList.length > 0 ? commitsList.length : (parsedFromMessage ?? '–');

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Header ── */}
      <div>
        <h1 className="text-xl font-semibold text-white mb-1">Analyze Repository</h1>
        <p className="text-sm text-gray-400">
          Reads your git history, generates AI summaries via Gemini, and stores them as
          searchable vector embeddings in ChromaDB.
        </p>
      </div>

      {/* ── Config card ── */}
      <div className="card p-5 space-y-5">
        <div>
          <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
            Commits to analyze
          </label>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={1} max={50} value={limit}
              onChange={e => setLimit(Number(e.target.value))}
              disabled={isLoading}
              className="flex-1 accent-violet-500 disabled:opacity-50"
            />
            <div className="w-16 text-center">
              <span className="text-2xl font-semibold text-violet-300">{limit}</span>
              <div className="text-xs text-gray-600">commits</div>
            </div>
          </div>
          {/* FIX: Gemini is free tier, not OpenAI */}
          <p className="text-xs text-gray-600 mt-1">
            Uses Gemini free tier — no cost. Rate limit: ~15 requests/min on free plan.
          </p>
        </div>

        {/* Pipeline steps — FIX: GPT → Gemini */}
        <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
          {[
            { icon: '📂', label: 'Read git log' },
            { icon: '✨', label: 'Gemini explains diff' },  // ← FIX
            { icon: '🔢', label: 'Create embedding' },
            { icon: '📦', label: 'Store in ChromaDB' },
          ].map((step, i) => (
            <div key={i} className="flex items-center gap-1">
              {i > 0 && <span className="text-gray-700">→</span>}
              <span className="flex items-center gap-1 bg-gray-800/80 px-2 py-1 rounded-md">
                <span>{step.icon}</span>
                <span>{step.label}</span>
              </span>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => run(limit)}
            disabled={isLoading}
            className="flex-1 py-2.5 px-4 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <><Spinner />Analyzing…</>
            ) : (
              <><span>▶</span>Run Analysis</>
            )}
          </button>
          {(isDone || isError) && (
            <button
              onClick={reset}
              className="px-4 py-2.5 text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 rounded-lg transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── Live log ── */}
      {progress.length > 0 && (
        <div className="card overflow-hidden animate-slide-up">
          <div className="px-4 py-2.5 border-b border-gray-800 flex items-center gap-2">
            {isLoading && <Spinner size="sm" />}
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
              {isLoading ? 'Running…' : isDone ? '✔ Complete' : '✘ Failed'}
            </span>
          </div>
          <div
            ref={logRef}
            className="p-4 font-mono text-xs text-gray-300 space-y-1 max-h-40 overflow-y-auto bg-black/20"
          >
            {progress.map(line => (
              <div key={line.id} className="leading-relaxed animate-fade-in">
                <span className="text-gray-600 mr-2 select-none">$</span>
                {line.text}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-center gap-2 text-gray-600">
                <span className="text-gray-600 mr-2 select-none">$</span>
                <span className="animate-pulse">▌</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Error banner ── */}
      {isError && (
        <div className="card border-red-800/60 bg-red-950/20 p-4 animate-slide-up">
          <p className="text-sm font-medium text-red-400 mb-1">Analysis failed</p>
          <p className="text-xs text-red-300/70 font-mono break-all">{error}</p>
          <div className="mt-3 text-xs text-gray-500 space-y-1.5 border-t border-gray-800 pt-3">
            <p className="font-medium text-gray-400">Common causes:</p>
            <p>• Backend not running → <code className="bg-gray-800 px-1 rounded">npm run dev</code> in backend folder</p>
            <p>• <code className="bg-gray-800 px-1 rounded">REPO_PATH</code> not set in backend <code className="bg-gray-800 px-1 rounded">.env</code></p>
            <p>• ChromaDB not running → <code className="bg-gray-800 px-1 rounded">docker start chromadb</code></p>
            <p>• Old OpenAI collection in ChromaDB → <code className="bg-gray-800 px-1 rounded">docker rm chromadb</code> then restart it</p>
            <p>• <code className="bg-gray-800 px-1 rounded">GEMINI_API_KEY</code> missing or wrong in <code className="bg-gray-800 px-1 rounded">.env</code></p>
          </div>
        </div>
      )}

      {/* ── Success results ── */}
      {isDone && result && (
        <div className="space-y-4 animate-slide-up">

          {/* FIX: show raw message if structured data missing */}
          {result.message && indexedCount === null && parsedFromMessage === null && (
            <div className="card p-4 text-sm text-gray-300 border-emerald-800/40 bg-emerald-950/10">
              <span className="text-emerald-400 mr-2">✔</span>
              {result.message}
            </div>
          )}

          {/* Summary stats */}
          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Indexed" value={displayIndexed} color="text-emerald-400" />
            <StatCard label="Skipped" value={skippedCount}   color="text-amber-400"  />
            <StatCard label="Commits" value={displayCommits} color="text-violet-400" />
          </div>

          {/* Indexed commits list — only shown if backend returns commits[] */}
          {commitsList.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-4 py-2.5 border-b border-gray-800">
                <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Indexed commits
                </span>
              </div>
              <div className="divide-y divide-gray-800/60 max-h-72 overflow-y-auto">
                {commitsList.map((c, i) => (
                  <div key={i} className="px-4 py-3 flex items-start gap-3">
                    <code className="text-xs font-mono text-violet-400 flex-shrink-0 mt-0.5 bg-violet-500/10 px-1.5 py-0.5 rounded">
                      {c.hash}
                    </code>
                    <div className="min-w-0">
                      <p className="text-sm text-gray-200 truncate">{c.message}</p>
                      {c.summary && (
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed line-clamp-2">
                          {c.summary}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Next step hint */}
          <div className="flex items-center gap-3 text-sm text-gray-400 bg-gray-800/40 rounded-xl p-4 border border-gray-800">
            <span className="text-2xl">✅</span>
            <div>
              <p className="font-medium text-white">Repository indexed successfully!</p>
              <p className="text-xs mt-0.5">
                Go to the <span className="text-violet-400">Ask</span> tab to ask questions about your codebase history.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="card p-4 text-center">
      <div className={`text-2xl font-semibold ${color}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
    </div>
  );
}

function Spinner({ size = 'md' }) {
  const s = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  return (
    <svg className={`${s} animate-spin text-violet-400`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  );
}
