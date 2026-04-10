/**
 * StepByStep.jsx
 * 
 * Step-by-step visual explanation of the conversion pipeline:
 *   Regex → AST → NFA (Thompson) → DFA (Subset Construction) → Min-DFA (Hopcroft)
 * 
 * This component is critical for university presentations — shows every
 * intermediate step with descriptions, state tables, and transitions.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Helper: render transition table for any automaton ─────────
function TransitionTable({ automaton, prefix = 'q' }) {
  if (!automaton || !automaton.transitions) return null;

  const { states, alphabet, transitions, startState, acceptStates } = automaton;
  const alphaList = (alphabet || []).filter(s => s !== 'ε');
  const hasEpsilon = alphabet?.includes('ε') || 
    [...(transitions?.values() || [])].some(m => m.has('ε'));

  const cols = hasEpsilon ? ['ε', ...alphaList] : alphaList;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm font-mono border-collapse">
        <thead>
          <tr className="bg-surface-100 dark:bg-surface-800/50">
            <th className="px-3 py-2 text-left text-surface-500 dark:text-surface-400 border border-surface-200 dark:border-surface-700">
              State
            </th>
            {cols.map(sym => (
              <th key={sym} className="px-3 py-2 text-center text-surface-500 dark:text-surface-400 border border-surface-200 dark:border-surface-700">
                {sym}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {states.map(state => (
            <tr key={state} className="hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors">
              <td className="px-3 py-2 border border-surface-200 dark:border-surface-700 font-bold">
                <span className="flex items-center gap-1">
                  {state === startState && <span className="text-primary-500">→</span>}
                  {acceptStates.has(state) && <span className="text-emerald-500">*</span>}
                  <span className={
                    acceptStates.has(state)
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-surface-700 dark:text-surface-300'
                  }>
                    {prefix}{state}
                  </span>
                </span>
              </td>
              {cols.map(sym => {
                const symbolMap = transitions.get(state);
                let targets = null;
                if (symbolMap) {
                  const t = symbolMap.get(sym);
                  if (t instanceof Set) {
                    targets = [...t].map(s => prefix + s).join(', ');
                  } else if (t !== undefined && t !== null) {
                    targets = prefix + t;
                  }
                }
                return (
                  <td key={sym} className="px-3 py-2 text-center border border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-400">
                    {targets || <span className="text-surface-300 dark:text-surface-400">∅</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Step card component ───────────────────────────────────────
function StepCard({ step, index, isOpen, onToggle }) {
  // Color based on step type
  const typeColors = {
    char: 'from-blue-500 to-blue-600',
    epsilon: 'from-emerald-500 to-emerald-600',
    concat: 'from-orange-500 to-orange-600',
    union: 'from-rose-500 to-rose-600',
    star: 'from-purple-500 to-purple-600',
    init: 'from-primary-500 to-primary-600',
    new_state: 'from-amber-500 to-amber-600',
    existing_state: 'from-surface-400 to-surface-500',
    remove_unreachable: 'from-red-500 to-red-600',
    add_dead_state: 'from-gray-500 to-gray-600',
    init_partition: 'from-violet-500 to-violet-600',
    split: 'from-pink-500 to-pink-600',
    final_partition: 'from-emerald-500 to-emerald-600',
    result: 'from-primary-500 to-primary-600',
  };

  const typeLabels = {
    char: 'Character',
    epsilon: 'Epsilon',
    concat: 'Concatenation',
    union: 'Union',
    star: 'Kleene Star',
    init: 'Initialize',
    new_state: 'New State',
    existing_state: 'Existing State',
    remove_unreachable: 'Remove Unreachable',
    add_dead_state: 'Dead State',
    init_partition: 'Initial Partition',
    split: 'Split',
    final_partition: 'Final Partition',
    result: 'Result',
  };

  const gradient = typeColors[step.type] || 'from-surface-400 to-surface-500';
  const label = typeLabels[step.type] || step.type;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 1) }}
      className="bg-white dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700/50 overflow-hidden shadow-md hover:shadow-lg transition-shadow"
    >
      <button
        onClick={onToggle}
        className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors"
      >
        {/* Step number badge */}
        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0`}>
          {index + 1}
        </div>

        {/* Step info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-surface-400 dark:text-surface-400 uppercase tracking-wider">
              {label}
            </span>
          </div>
          <p className="text-sm text-surface-700 dark:text-surface-300 mt-0.5 truncate">
            {step.description}
          </p>
        </div>

        {/* Chevron */}
        <motion.svg
          animate={{ rotate: isOpen ? 180 : 0 }}
          className="w-5 h-5 text-surface-400 dark:text-surface-500 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </motion.svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3">
              {/* Full description */}
              <div className="p-3 bg-surface-50 dark:bg-surface-900/40 rounded-lg text-sm text-surface-600 dark:text-surface-400">
                {step.description}
              </div>

              {/* New transitions added */}
              {step.newTransitions && step.newTransitions.length > 0 && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
                    Transitions Added:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {step.newTransitions.map((t, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-md text-xs font-mono"
                      >
                        q{t.from} <span className="text-surface-400 dark:text-surface-500">—{t.symbol}→</span> q{t.to}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* States involved */}
              {step.states && step.states.length > 0 && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
                    New States:
                  </span>
                  <div className="flex gap-2">
                    {step.states.map(s => (
                      <span key={s} className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-md text-xs font-mono font-bold">
                        q{s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Partition info for minimization */}
              {step.partition && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
                    Partition:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {step.partition.map((group, gi) => (
                      <span
                        key={gi}
                        className="px-2.5 py-1 bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 rounded-md text-xs font-mono"
                      >
                        {'{'}{group.map(s => 'D' + s).join(', ')}{'}'}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Subgroups for split */}
              {step.subgroups && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
                    Split Into:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {step.subgroups.map((sg, gi) => (
                      <span
                        key={gi}
                        className="px-2.5 py-1 bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 rounded-md text-xs font-mono"
                      >
                        {'{'}{sg.map(s => 'D' + s).join(', ')}{'}'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main StepByStep component ─────────────────────────────────
export default function StepByStep({ 
  nfa, dfa, minimizedDFA,
  nfaSteps, dfaSteps, minSteps,
  regex 
}) {
  const [activePhase, setActivePhase] = useState('nfa');
  const [openSteps, setOpenSteps] = useState(new Set([0]));
  const [expandAll, setExpandAll] = useState(false);

  const phases = [
    { id: 'nfa', label: 'Regex → NFA', icon: '1', desc: "Thompson's Construction", steps: nfaSteps },
    { id: 'dfa', label: 'NFA → DFA', icon: '2', desc: 'Subset Construction', steps: dfaSteps },
    { id: 'min', label: 'DFA → Min-DFA', icon: '3', desc: "Hopcroft's Minimization", steps: minSteps },
  ];

  const currentPhase = phases.find(p => p.id === activePhase);
  const currentSteps = currentPhase?.steps || [];

  const toggleStep = (index) => {
    setOpenSteps(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const toggleExpandAll = () => {
    if (expandAll) {
      setOpenSteps(new Set());
    } else {
      setOpenSteps(new Set(currentSteps.map((_, i) => i)));
    }
    setExpandAll(!expandAll);
  };

  // Get the automaton for the current phase
  const currentAutomaton = activePhase === 'nfa' ? nfa : activePhase === 'dfa' ? dfa : minimizedDFA;
  const currentPrefix = activePhase === 'nfa' ? 'q' : activePhase === 'dfa' ? 'D' : 'M';

  if (!nfa) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-20 text-center"
      >
        <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-surface-700 dark:text-surface-300 mb-2">
          No Steps to Show
        </h3>
        <p className="text-surface-500 dark:text-surface-400">
          Enter a regex in the Builder tab and click Analyze to see the step-by-step conversion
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
        <h2 className="text-2xl font-bold text-surface-800 dark:text-surface-100">
          Step-by-Step Conversion
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mt-1">
          Detailed walkthrough of <span className="font-mono text-primary-500">{regex}</span> conversion pipeline
        </p>
      </div>

      {/* Phase selector */}
      <div className="grid grid-cols-3 gap-3">
        {phases.map(phase => (
          <button
            key={phase.id}
            onClick={() => { setActivePhase(phase.id); setOpenSteps(new Set([0])); setExpandAll(false); }}
            className={`relative p-4 rounded-xl border-2 transition-all duration-200 text-left ${
              activePhase === phase.id
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 shadow-lg shadow-primary-500/10'
                : 'border-surface-200 dark:border-surface-700/50 bg-white dark:bg-surface-800/50 hover:border-primary-300 dark:hover:border-primary-700'
            }`}
          >
            <div className="text-lg mb-1">{phase.icon}</div>
            <div className={`text-sm font-bold ${
              activePhase === phase.id
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-surface-700 dark:text-surface-300'
            }`}>
              {phase.label}
            </div>
            <div className="text-xs text-surface-400 dark:text-surface-400 mt-0.5">
              {phase.desc}
            </div>
            <div className="text-xs text-surface-400 dark:text-surface-400 mt-1">
              {phase.steps?.length || 0} steps
            </div>
          </button>
        ))}
      </div>

      {/* Pipeline visualization */}
      <div className="flex items-center justify-center gap-3 text-sm">
        <span className="px-3 py-1.5 bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg font-mono text-xs">
          Regex
        </span>
        <span className="text-surface-300 dark:text-surface-400">→</span>
        <span className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all ${
          activePhase === 'nfa' ? 'bg-primary-500 text-white shadow-md' : 'bg-surface-100 dark:bg-surface-700 text-surface-500 dark:text-surface-400'
        }`}>
          NFA
        </span>
        <span className="text-surface-300 dark:text-surface-400">→</span>
        <span className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all ${
          activePhase === 'dfa' ? 'bg-primary-500 text-white shadow-md' : 'bg-surface-100 dark:bg-surface-700 text-surface-500 dark:text-surface-400'
        }`}>
          DFA
        </span>
        <span className="text-surface-300 dark:text-surface-400">→</span>
        <span className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-all ${
          activePhase === 'min' ? 'bg-primary-500 text-white shadow-md' : 'bg-surface-100 dark:bg-surface-700 text-surface-500 dark:text-surface-400'
        }`}>
          Min-DFA
        </span>
      </div>

      {/* Transition table for current automaton */}
      {currentAutomaton && (
        <div className="bg-white dark:bg-surface-800/50 rounded-2xl border border-surface-200 dark:border-surface-700/50 shadow-lg p-5">
          <h3 className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider mb-3">
            {currentPhase?.label} — Transition Table
          </h3>
          <TransitionTable automaton={currentAutomaton} prefix={currentPrefix} />
          <div className="mt-3 flex gap-4 text-xs text-surface-400 dark:text-surface-400">
            <span>→ = Start state</span>
            <span>* = Accept state</span>
            <span>∅ = No transition</span>
          </div>
        </div>
      )}

      {/* Step controls */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-surface-600 dark:text-surface-400">
          {currentSteps.length} Construction Steps
        </span>
        <button
          onClick={toggleExpandAll}
          className="px-3 py-1.5 text-xs bg-surface-200 dark:bg-surface-700 hover:bg-surface-300 dark:hover:bg-surface-600 rounded-lg text-surface-600 dark:text-surface-300 transition-colors"
        >
          {expandAll ? 'Collapse All' : 'Expand All'}
        </button>
      </div>

      {/* Steps list */}
      <div className="space-y-2">
        {currentSteps.map((step, i) => (
          <StepCard
            key={i}
            step={step}
            index={i}
            isOpen={openSteps.has(i)}
            onToggle={() => toggleStep(i)}
          />
        ))}
      </div>
    </motion.div>
  );
}
