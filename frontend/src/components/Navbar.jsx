// src/components/Navbar.jsx
import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { checkHealth } from '../lib/api.js';

export default function Navbar() {
  const [online, setOnline] = useState(null);  // null=checking, true, false

  useEffect(() => {
    checkHealth().then(setOnline);
    const t = setInterval(() => checkHealth().then(setOnline), 15000);
    return () => clearInterval(t);
  }, []);

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-violet-500/20 text-violet-300'
        : 'text-gray-400 hover:text-white hover:bg-gray-800'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-gray-800/80 bg-[#0d0d0f]/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">

        {/* Logo */}
        <div className="flex items-center gap-2.5 mr-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-violet-500/20">
            W
          </div>
          <span className="font-semibold text-white tracking-tight">WHYC</span>
          <span className="text-gray-600 text-xs hidden sm:block">Codebase Memory AI</span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          <NavLink to="/"       end       className={linkClass}>Analyze</NavLink>
          <NavLink to="/search"           className={linkClass}>Ask</NavLink>
          <NavLink to="/history"          className={linkClass}>History</NavLink>
        </nav>

        {/* Backend status */}
        <div className="ml-auto flex items-center gap-2 text-xs">
          {online === null && (
            <span className="text-gray-600">checking…</span>
          )}
          {online === true && (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow" />
              <span className="text-emerald-400 font-medium hidden sm:block">Backend online</span>
            </>
          )}
          {online === false && (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              <span className="text-red-400 hidden sm:block">Backend offline — start your Express server</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
