// src/components/HistoryPage.jsx
// Shows all queries made during this browser session (stored in React state).
// Since there's no backend persistence, this resets on page refresh.

export default function HistoryPage({ history, onClear }) {
  if (!history || history.length === 0) {
    return (
      <div className="animate-fade-in">
        <h1 className="text-xl font-semibold text-white mb-1">Query History</h1>
        <p className="text-sm text-gray-400 mb-8">All questions asked this session</p>
        <div className="flex flex-col items-center justify-center py-20 text-gray-600">
          <span className="text-4xl mb-3">📋</span>
          <p className="text-sm">No queries yet this session.</p>
          <p className="text-xs mt-1">Go to <span className="text-violet-400">Ask</span> to start asking questions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white mb-1">Query History</h1>
          <p className="text-sm text-gray-400">{history.length} question{history.length !== 1 ? 's' : ''} this session</p>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-gray-600 hover:text-red-400 transition-colors px-3 py-1.5 rounded border border-gray-800 hover:border-red-900"
        >
          Clear all
        </button>
      </div>

      <div className="space-y-4">
        {history.map((item, i) => (
          <div key={item.id} className="card p-5 space-y-3">
            {/* Question */}
            <div className="flex items-start gap-3">
              <span className="text-xs font-mono text-gray-700 mt-0.5 w-5 text-right flex-shrink-0">
                #{history.length - i}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-violet-300">{item.query}</p>
                <p className="text-xs text-gray-600 mt-0.5">
                  {item.ts.toLocaleString('en-US', {
                    month: 'short', day: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}
                </p>
              </div>
            </div>

            {/* Answer */}
            <div className="ml-8">
              {item.loading ? (
                <p className="text-xs text-gray-600 italic">Loading…</p>
              ) : item.error ? (
                <p className="text-xs text-red-400 font-mono">{item.error}</p>
              ) : (
                <p className="text-sm text-gray-300 leading-relaxed">{item.answer}</p>
              )}
            </div>

            {/* Sources */}
            {item.sources?.length > 0 && (
              <div className="ml-8 flex flex-wrap gap-2">
                {item.sources.map((src, j) => (
                  <span key={j} className="text-xs font-mono text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full">
                    {src.hash?.slice(0, 7) ?? src.hash}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
