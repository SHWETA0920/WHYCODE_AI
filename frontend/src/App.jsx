// src/App.jsx
// Root component. Holds query history at the top level so it can be
// shared between the Ask page and the History page.

import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar      from './components/Navbar.jsx';
import AnalyzePanel from './components/AnalyzePanel.jsx';
import QueryPanel   from './components/QueryPanel.jsx';
import HistoryPage  from './components/HistoryPage.jsx';
import { useQuery } from './hooks/useQuery.js';

export default function App() {
  // useQuery is instantiated here so history persists across tab switches
  const queryState = useQuery();

  return (
    <div className="min-h-screen bg-[#0d0d0f]">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-6">
        <Routes>
          {/* Default → Analyze tab */}
          <Route path="/"        element={<AnalyzePanel />} />
          <Route path="/search"  element={<QueryPanelWrapper queryState={queryState} />} />
          <Route path="/history" element={
            <HistoryPage
              history={queryState.history}
              onClear={queryState.clearHistory}
            />
          } />
          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

// Wrapper so QueryPanel receives the shared queryState
function QueryPanelWrapper({ queryState }) {
  return <QueryPanel queryState={queryState} />;
}
