/**
 * StringGenerator.jsx
 * 
 * Generate valid strings from a regular expression.
 * Features:
 * - Adjustable max string length and count
 * - Table display with copy-to-clipboard
 * - Uses DFA-based BFS generation
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateStrings } from '../algorithms/stringGenerator';

export default function StringGenerator({ dfa, regex }) {
  const [maxLength, setMaxLength] = useState(6);
  const [maxCount, setMaxCount] = useState(30);
  const [generated, setGenerated] = useState(null);
  const [copied, setCopied] = useState(-1);

  const handleGenerate = () => {
    if (!dfa) return;
    const strings = generateStrings(dfa, maxLength, maxCount);
    setGenerated(strings);
  };

  const copyToClipboard = (str, index) => {
    navigator.clipboard.writeText(str).then(() => {
      setCopied(index);
      setTimeout(() => setCopied(-1), 1500);
    });
  };

  const copyAll = () => {
    if (!generated) return;
    const text = generated.join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(-2);
      setTimeout(() => setCopied(-1), 1500);
    });
  };

  if (!dfa) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-20 text-center"
      >
        <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-surface-700 dark:text-surface-300 mb-2">
          No regex analyzed yet
        </h3>
        <p className="text-surface-500 dark:text-surface-400">
          Enter a regex in the Builder tab and click Analyze first
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-surface-800 dark:text-surface-200">
          String Generator
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mt-1">
          Generate valid strings accepted by <span className="font-mono text-primary-500">{regex}</span>
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white/70 dark:bg-[#1c1c1e]/70 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-4">
          Generator Options
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Max length slider */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
              Max Length
            </label>
            <div className="flex items-center gap-3">
              <input
                id="gen-max-length"
                type="number"
                min="0"
                max="20"
                value={maxLength}
                onChange={(e) => setMaxLength(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full px-4 py-3 bg-black/5 dark:bg-white/5 border border-transparent rounded-xl focus:border-primary-500 focus:bg-white dark:focus:bg-black focus:ring-4 focus:ring-primary-500/10 outline-none transition-all text-black dark:text-white"
              />
              <span className="text-sm font-medium text-surface-500 dark:text-surface-400">chars</span>
            </div>
          </div>

          {/* Limit slider */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
              Output Limit
            </label>
            <div className="flex items-center gap-3">
              <input
                id="gen-limit"
                type="number"
                min="1"
                max="1000"
                value={maxCount}
                onChange={(e) => setMaxCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-4 py-3 bg-black/5 dark:bg-white/5 border border-transparent rounded-xl focus:border-primary-500 focus:bg-white dark:focus:bg-black focus:ring-4 focus:ring-primary-500/10 outline-none transition-all text-black dark:text-white"
              />
              <span className="text-sm font-medium text-surface-500 dark:text-surface-400">strings</span>
            </div>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleGenerate}
          className="w-full mt-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-sm transition-colors"
        >
          Generate Strings
        </motion.button>
      </div>

      {/* Results */}
      <AnimatePresence>
        {generated && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-white/70 dark:bg-[#1c1c1e]/70 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl overflow-hidden shadow-sm"
          >
            {/* Results header */}
            <div className="px-6 py-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-surface-600 dark:text-surface-400">
                  Generated {generated.length} string{generated.length !== 1 ? 's' : ''}
                </span>
                <span className="text-xs text-surface-400 dark:text-surface-400 ml-2">
                  (max length: {maxLength})
                </span>
              </div>
              <button
                onClick={copyAll}
                className="px-3 py-1.5 text-sm bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg text-surface-600 dark:text-surface-300 transition-colors"
              >
                {copied === -2 ? 'Copied!' : 'Copy All'}
              </button>
            </div>

            {/* Results table */}
            {generated.length === 0 ? (
              <div className="p-8 text-center text-surface-500 dark:text-surface-400">
                <span className="text-3xl mb-2 block tracking-widest leading-none">...</span>
                No strings found with the given constraints. Try increasing the max length.
              </div>
            ) : (
              <div className="divide-y divide-surface-100 dark:divide-surface-700/30 max-h-[400px] overflow-y-auto">
                {generated.map((str, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.5) }}
                    className="px-6 py-3 flex items-center justify-between hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      <span className="w-8 h-8 flex items-center justify-center bg-primary-50 dark:bg-primary-900/20 text-primary-500 rounded-lg text-xs font-bold">
                        {i + 1}
                      </span>
                      <span className="font-mono text-surface-700 dark:text-surface-300 text-sm">
                        {str === '' ? (
                          <span className="text-emerald-500 italic">ε (empty string)</span>
                        ) : (
                          str
                        )}
                      </span>
                      <span className="text-xs text-surface-400 dark:text-surface-400">
                        len={str.length}
                      </span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(str, i)}
                      className="opacity-0 group-hover:opacity-100 px-2 py-1 text-xs bg-surface-200 dark:bg-surface-700 rounded-md transition-all text-surface-500 dark:text-surface-400"
                    >
                      {copied === i ? 'Copied' : 'Copy'}
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
