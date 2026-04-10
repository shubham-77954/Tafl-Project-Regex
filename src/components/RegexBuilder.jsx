/**
 * RegexBuilder.jsx
 * 
 * Interactive regex building interface with:
 * - Button palette for regex operators
 * - Manual text input with syntax highlighting
 * - Preset regex examples
 * - Regex history (localStorage)
 * - Live validation
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { parseRegex } from '../algorithms/regexParser';

// ── Preset regex examples ─────────────────────────────────────
const PRESETS = [
  { label: '(a|b)*abb',       regex: '(a|b)*abb',       desc: 'Strings over {a,b} ending in abb' },
  { label: '0(0|1)*1',        regex: '0(0|1)*1',        desc: 'Binary strings starting with 0, ending with 1' },
  { label: '(a|b)*',          regex: '(a|b)*',          desc: 'All strings over {a,b}' },
  { label: 'a*b*',            regex: 'a*b*',            desc: 'Zero or more a\'s followed by zero or more b\'s' },
  { label: '(ab)*',           regex: '(ab)*',           desc: 'Strings of repeated ab' },
  { label: '(a|b)(a|b)(a|b)', regex: '(a|b)(a|b)(a|b)', desc: 'All strings of length 3 over {a,b}' },
  { label: 'a(a|b)*b',        regex: 'a(a|b)*b',        desc: 'Strings starting with a, ending with b' },
  { label: '(aa|bb)*',        regex: '(aa|bb)*',        desc: 'Even-length strings of paired characters' },
];

// ── Operator buttons ──────────────────────────────────────────
const OPERATORS = [
  { label: 'a',  value: 'a',  title: 'Symbol a',       category: 'symbol' },
  { label: 'b',  value: 'b',  title: 'Symbol b',       category: 'symbol' },
  { label: '0',  value: '0',  title: 'Symbol 0',       category: 'symbol' },
  { label: '1',  value: '1',  title: 'Symbol 1',       category: 'symbol' },
  { label: 'ε',  value: 'ε',  title: 'Epsilon',        category: 'symbol' },
  { label: '|',  value: '|',  title: 'Union (OR)',      category: 'operator' },
  { label: '·',  value: '',   title: 'Concatenation',   category: 'operator', isConcatHint: true },
  { label: '*',  value: '*',  title: 'Kleene Star',     category: 'operator' },
  { label: '+',  value: '+',  title: 'Kleene Plus',     category: 'operator' },
  { label: '?',  value: '?',  title: 'Optional',        category: 'operator' },
  { label: '(',  value: '(',  title: 'Left Paren',      category: 'paren' },
  { label: ')',  value: ')',  title: 'Right Paren',     category: 'paren' },
];

// ── Syntax highlighting ───────────────────────────────────────
function highlightRegex(regex) {
  const spans = [];
  for (let i = 0; i < regex.length; i++) {
    const ch = regex[i];
    let className = 'text-black dark:text-white'; // default (symbols)

    if (ch === '|') {
      className = 'text-rose-500 font-bold';
    } else if (ch === '*' || ch === '+' || ch === '?') {
      className = 'text-amber-500 font-bold';
    } else if (ch === '(' || ch === ')') {
      className = 'text-primary-400 font-bold';
    } else if (ch === 'ε') {
      className = 'text-emerald-400 italic';
    }

    spans.push(
      <span key={i} className={className}>{ch}</span>
    );
  }
  return spans;
}

export default function RegexBuilder({ regex, onRegexChange, onAnalyze }) {
  const [error, setError] = useState(null);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('regexlab-history') || '[]');
    } catch { return []; }
  });
  const [showPresets, setShowPresets] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const inputRef = useRef(null);

  // Validate regex on change
  useEffect(() => {
    if (!regex.trim()) {
      setError(null);
      return;
    }
    try {
      parseRegex(regex);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [regex]);

  // Save to history
  const saveToHistory = useCallback((r) => {
    if (!r.trim()) return;
    const newHistory = [r, ...history.filter(h => h !== r)].slice(0, 20);
    setHistory(newHistory);
    localStorage.setItem('regexlab-history', JSON.stringify(newHistory));
  }, [history]);

  const handleAnalyze = () => {
    if (error || !regex.trim()) return;
    saveToHistory(regex);
    onAnalyze(regex);
  };

  const insertAtCursor = (value) => {
    const input = inputRef.current;
    if (!input) {
      onRegexChange(regex + value);
      return;
    }
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const newRegex = regex.slice(0, start) + value + regex.slice(end);
    onRegexChange(newRegex);
    // Restore cursor position after React re-render
    setTimeout(() => {
      input.selectionStart = input.selectionEnd = start + value.length;
      input.focus();
    }, 0);
  };

  const clearRegex = () => {
    onRegexChange('');
    inputRef.current?.focus();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-black dark:text-white">
          Regex Builder
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mt-1">
          Build your regular expression using the palette or type directly
        </p>
      </div>

      {/* Main card */}
      <div className="relative z-50 bg-white/70 dark:bg-[#1c1c1e]/70 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl shadow-sm">
        {/* Input section */}
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
              Regular Expression
            </label>
            <div className="relative group">
              <input
                ref={inputRef}
                id="regex-input"
                type="text"
                value={regex}
                onChange={(e) => onRegexChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                placeholder="e.g. (a|b)*abb"
                className="w-full px-5 py-4 text-xl font-mono bg-black/5 dark:bg-white/5 border border-transparent rounded-xl focus:border-primary-500 focus:bg-white dark:focus:bg-black focus:ring-4 focus:ring-primary-500/10 outline-none transition-all duration-200 text-black dark:text-white"
                spellCheck={false}
                autoComplete="off"
              />
              {regex && (
                <button
                  onClick={clearRegex}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors text-surface-500 dark:text-surface-400"
                  title="Clear"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-sm font-mono overflow-hidden mt-3"
                >
                  Error: {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Highlighted preview */}
            {regex && !error && (
              <div className="px-5 py-3 mt-3 bg-black/5 dark:bg-white/5 rounded-xl border border-transparent">
                <span className="text-xs text-surface-500 dark:text-surface-400 mr-3 uppercase tracking-wider">Preview:</span>
                <span className="font-mono text-lg tracking-wide">
                  {highlightRegex(regex)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action bar and Dropdowns */}
        <div className="px-6 py-4 bg-surface-50/50 dark:bg-surface-800/30 border-t border-black/5 dark:border-white/5 flex flex-wrap gap-4 items-center rounded-b-2xl">
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={handleAnalyze}
            disabled={!!error || !regex.trim()}
            className="px-8 py-3 bg-primary-500 text-white font-semibold rounded-xl shadow-sm disabled:opacity-40"
          >
            Analyze
          </motion.button>
          
          <div className="hidden sm:block w-px h-6 bg-black/10 dark:bg-white/10 mx-2" />

          {/* Presets dropdown */}
          <div className="relative">
            <button
              onClick={() => { setShowPresets(!showPresets); setShowHistory(false); }}
              className="px-4 py-2 hover:bg-black/5 dark:hover:bg-white/5 text-black dark:text-white font-medium rounded-lg transition-colors border border-black/5 dark:border-white/5"
            >
              Presets ▾
            </button>
            <AnimatePresence>
              {showPresets && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute top-full mt-2 left-0 w-80 bg-white/95 dark:bg-[#2c2c2e]/95 backdrop-blur-3xl rounded-xl shadow-2xl border border-black/10 dark:border-white/20 z-[100] origin-top-left overflow-visible"
                >
                  <div className="p-2 max-h-56 overflow-y-scroll" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {PRESETS.map((preset, i) => (
                      <button
                        key={i}
                        onClick={() => { onRegexChange(preset.regex); setShowPresets(false); }}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors group"
                      >
                        <div className="font-mono text-sm text-primary-600 dark:text-primary-400 group-hover:text-primary-500">
                          {preset.label}
                        </div>
                        <div className="text-xs text-surface-500 dark:text-surface-400 mt-1 line-clamp-1">
                          {preset.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* History dropdown */}
          {history.length > 0 && (
            <div className="relative">
              <button
                onClick={() => { setShowHistory(!showHistory); setShowPresets(false); }}
                className="px-4 py-2 hover:bg-black/5 dark:hover:bg-white/5 text-black dark:text-white font-medium rounded-lg transition-colors border border-black/5 dark:border-white/5"
              >
                History ▾
              </button>
              <AnimatePresence>
                {showHistory && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute top-full mt-2 left-0 w-64 bg-white/95 dark:bg-[#2c2c2e]/95 backdrop-blur-3xl rounded-xl shadow-2xl border border-black/10 dark:border-white/20 z-[100] origin-top-left overflow-visible"
                  >
                    <div className="p-2 max-h-56 overflow-y-scroll" style={{ WebkitOverflowScrolling: 'touch' }}>
                      {history.map((h, i) => (
                        <button
                          key={i}
                          onClick={() => { onRegexChange(h); setShowHistory(false); }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 font-mono text-sm text-black dark:text-white transition-colors"
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-0 bg-white/70 dark:bg-[#1c1c1e]/70 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-6 shadow-sm">
        <h3 className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-4">
          Quick Insert
        </h3>
        <div className="flex flex-wrap gap-2">
          {OPERATORS.map((op, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => !op.isConcatHint && onRegexChange(regex + op.value)}
              disabled={op.isConcatHint}
              className={`px-4 py-2 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 ${op.isConcatHint ? 'text-surface-400 dark:text-surface-400' : 'text-black dark:text-white'} rounded-lg font-mono text-lg transition-colors border border-black/5 dark:border-white/5 shadow-sm`}
              title={op.title}
            >
              {op.label}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
