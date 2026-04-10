/**
 * App.jsx
 * 
 * Main application component with tab-based navigation.
 * Orchestrates all features:
 *   - Regex Builder (input)
 *   - Automata Visualizer (NFA/DFA/Min-DFA graphs)
 *   - String Generator (enumerate accepted strings)
 *   - Equivalence Checker (compare two regexes)
 *   - Step-by-Step (detailed conversion explanation)
 */

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import Navbar from './components/Navbar';
import RegexBuilder from './components/RegexBuilder';
import AutomataVisualizer from './components/AutomataVisualizer';
import StringGenerator from './components/StringGenerator';
import EquivalenceChecker from './components/EquivalenceChecker';
import StepByStep from './components/StepByStep';

import { parseRegex } from './algorithms/regexParser';
import { regexToNFA } from './algorithms/regexToNFA';
import { nfaToDFA } from './algorithms/nfaToDFA';
import { minimizeDFA } from './algorithms/minimizeDFA';

// ── Page transition variants ──────────────────────────────────
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('builder');
  const [regex, setRegex] = useState('');

  // Computed automata state
  const [currentRegex, setCurrentRegex] = useState('');
  const [nfa, setNfa] = useState(null);
  const [dfa, setDfa] = useState(null);
  const [minimizedDfa, setMinimizedDfa] = useState(null);
  const [nfaSteps, setNfaSteps] = useState([]);
  const [dfaSteps, setDfaSteps] = useState([]);
  const [minSteps, setMinSteps] = useState([]);
  const [analyzeError, setAnalyzeError] = useState(null);

  // ── Handle analyze ────────────────────────────────────────
  const handleAnalyze = useCallback((regexStr) => {
    setAnalyzeError(null);
    try {
      // Step 1: Parse regex to AST
      const ast = parseRegex(regexStr);

      // Step 2: Convert AST to NFA (Thompson construction)
      const { nfa: nfaResult, steps: nfaStepsResult } = regexToNFA(ast);

      // Step 3: Convert NFA to DFA (Subset construction)
      const { dfa: dfaResult, steps: dfaStepsResult } = nfaToDFA(nfaResult);

      // Step 4: Minimize DFA (Hopcroft)
      const { minimizedDFA: minDfaResult, steps: minStepsResult } = minimizeDFA(dfaResult);

      // Store results
      setCurrentRegex(regexStr);
      setNfa(nfaResult);
      setDfa(dfaResult);
      setMinimizedDfa(minDfaResult);
      setNfaSteps(nfaStepsResult);
      setDfaSteps(dfaStepsResult);
      setMinSteps(minStepsResult);

      // Auto-switch to visualizer tab
      setActiveTab('visualizer');
    } catch (e) {
      setAnalyzeError(e.message);
    }
  }, []);

  // ── Render active tab content ─────────────────────────────
  const renderTab = () => {
    switch (activeTab) {
      case 'builder':
        return (
          <div className="space-y-4">
            <RegexBuilder
              regex={regex}
              onRegexChange={setRegex}
              onAnalyze={handleAnalyze}
            />
            {/* Error display */}
            {analyzeError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="px-5 py-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl text-red-600 dark:text-red-400 text-sm font-mono"
              >
                Error: {analyzeError}
              </motion.div>
            )}
            {/* Quick stats if analyzed */}
            {nfa && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 md:grid-cols-4 gap-3"
              >
                {[
                  { label: 'Current Regex', value: currentRegex },
                  { label: 'NFA States', value: nfa.states.length },
                  { label: 'DFA States', value: dfa?.states?.length || '-' },
                  { label: 'Min-DFA States', value: minimizedDfa?.states?.length || '-' },
                ].map((stat, i) => (
                  <div key={i} className="bg-white dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700/50 p-4 shadow-md">
                    <div className="text-xs font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
                      {stat.label}
                    </div>
                    <div className="text-lg font-bold text-surface-800 dark:text-surface-200 font-mono mt-0.5 truncate">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        );

      case 'visualizer':
        return (
          <AutomataVisualizer
            nfa={nfa}
            dfa={dfa}
            minimizedDFA={minimizedDfa}
            regex={currentRegex}
          />
        );

      case 'generator':
        return (
          <StringGenerator
            dfa={dfa}
            regex={currentRegex}
          />
        );

      case 'equivalence':
        return <EquivalenceChecker />;

      case 'steps':
        return (
          <StepByStep
            nfa={nfa}
            dfa={dfa}
            minimizedDFA={minimizedDfa}
            nfaSteps={nfaSteps}
            dfaSteps={dfaSteps}
            minSteps={minSteps}
            regex={currentRegex}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black text-surface-900 dark:text-surface-50 transition-colors duration-300 selection:bg-primary-500/30 selection:text-primary-900 dark:selection:text-primary-50">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            {renderTab()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-200/50 dark:border-surface-800/50 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs text-surface-400 dark:text-surface-600">
            RegexLab — Interactive Regular Expression Analyzer & Equivalence Checker
          </p>
          <p className="text-xs text-surface-300 dark:text-surface-700 mt-1">
            Theory of Automata & Formal Languages
          </p>
        </div>
      </footer>
    </div>
  );
}
