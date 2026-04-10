/**
 * EquivalenceChecker.jsx
 * 
 * Compare two regular expressions for equivalence.
 * Shows whether they're equivalent or provides a counterexample.
 */

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { checkEquivalence } from '../algorithms/equivalence';
import ReactFlow, { Background, Controls, useNodesState, useEdgesState, Handle, Position } from 'reactflow';
import { automatonToGraph } from '../utils/graphLayout';
import { useTheme } from '../utils/themeContext';
import 'reactflow/dist/style.css';

// ── Custom Node Component for Equivalence ──────────────────────
function EquivNodeComponent({ data }) {
  const { label, isAccept, isStart } = data;
  return (
    <div
      className={`
        w-[50px] h-[50px] rounded-full flex items-center justify-center text-[10px] font-semibold font-mono
        transition-all duration-300 relative bg-white dark:bg-[#1c1c1e] text-black dark:text-white
        ${isAccept
          ? 'border-2 border-primary-500 shadow-sm'
          : 'border border-black/10 dark:border-white/10 shadow-sm'
        }
      `}
    >
      <Handle type="target" position={Position.Left} className="opacity-0" />
      {isAccept && <div className="absolute inset-[2px] rounded-full border border-primary-500/50 pointer-events-none" />}
      {isStart && <div className="absolute -left-1 -top-1 w-3 h-3 bg-primary-500 rounded-full flex items-center justify-center"><span className="text-[6px] text-white">▶</span></div>}
      <span className="text-center leading-tight whitespace-pre-line">{label}</span>
      <Handle type="source" position={Position.Right} className="opacity-0" />
    </div>
  );
}

// ── Custom Edge Component for Equivalence ──────────────────────
import { BaseEdge, getBezierPath, EdgeLabelRenderer } from 'reactflow';

function CustomAutomataEdgeComponent({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style, markerEnd, data }) {
  const { isSelfLoop, isBackEdge, hasBiDir, label } = data || {};
  let path, labelX, labelY;

  if (isSelfLoop) {
    const nodeCx = (sourceX + targetX) / 2;
    const nodeCy = sourceY;
    path = `M ${nodeCx - 10} ${nodeCy - 20} C ${nodeCx - 40} ${nodeCy - 60}, ${nodeCx + 40} ${nodeCy - 60}, ${nodeCx + 10} ${nodeCy - 20}`;
    labelX = nodeCx; labelY = nodeCy - 55;
  } else if (hasBiDir || isBackEdge) {
    const isForward = !isBackEdge;
    const cx = (sourceX + targetX) / 2;
    const cy = (sourceY + targetY) / 2;
    const bow = isForward ? -50 : 50;
    path = `M ${sourceX} ${sourceY} Q ${cx} ${cy + bow} ${targetX} ${targetY}`;
    labelX = cx; labelY = cy + bow/2 - (isForward ? 10 : -10);
  } else {
    [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  }

  return (
    <>
      <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan text-[10px] font-mono font-bold text-black dark:text-white bg-white/80 dark:bg-surface-800/80 px-1 rounded backdrop-blur shadow-sm z-20"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = { automataNode: EquivNodeComponent };
const edgeTypes = { customAutomataEdge: CustomAutomataEdgeComponent };

function MiniGraph({ automaton, prefix }) {
  const { isDark } = useTheme();

  const { nodes: layoutNodes, edges: layoutEdges } = useMemo(() => {
    if (!automaton) return { nodes: [], edges: [] };
    return automatonToGraph(automaton, prefix, { isDark });
  }, [automaton, prefix, isDark]);

  const [nodes, setNodes] = useNodesState(layoutNodes);
  const [edges, setEdges] = useEdgesState(layoutEdges);

  useEffect(() => {
    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [layoutNodes, layoutEdges, setNodes, setEdges]);

  return (
    <div className="h-[300px] w-full rounded-xl overflow-hidden border border-black/8 dark:border-white/10">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        style={{ background: isDark ? '#1c1c1e' : '#fafafa' }}
      >
        <Background color={isDark ? '#3a3a3c' : '#e5e7eb'} gap={20} size={1.5} style={{ opacity: 0.7 }} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

// Quick presets — pairs known to be equivalent or not
const PAIR_PRESETS = [
  { r1: '(a|b)*',     r2: '(b|a)*',     eq: true,  label: 'Equivalent' },
  { r1: 'a*b*',       r2: '(ab)*',      eq: false, label: 'Not equivalent' },
  { r1: 'a(b|c)',     r2: 'ab|ac',      eq: true,  label: 'Distributive law' },
  { r1: '(a*)*',      r2: 'a*',         eq: true,  label: 'Star idempotent' },
  { r1: '(a|b)*a',    r2: '(a|b)*b',    eq: false, label: 'Different endings' },
  { r1: 'a*|b*',      r2: '(a|b)*',     eq: false, label: 'Union vs star' },
];

export default function EquivalenceChecker() {
  const [regex1, setRegex1] = useState('');
  const [regex2, setRegex2] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCheck = () => {
    if (!regex1.trim() || !regex2.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    // Use setTimeout to allow UI to update before heavy computation
    setTimeout(() => {
      try {
        const res = checkEquivalence(regex1.trim(), regex2.trim());
        setResult(res);
      } catch (e) {
        setError(e.message);
      }
      setLoading(false);
    }, 50);
  };

  const loadPreset = (preset) => {
    setRegex1(preset.r1);
    setRegex2(preset.r2);
    setResult(null);
    setError(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-surface-800 dark:text-surface-100">
          Regex Equivalence Checker
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mt-1">
          Check if two regular expressions describe the same language
        </p>
      </div>

      {/* Input cards */}
      <div className="bg-white/70 dark:bg-[#1c1c1e]/70 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Regex 1 */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
              Regex 1 (R₁)
            </label>
            <input
              id="equiv-regex1-input"
              type="text"
              value={regex1}
              onChange={(e) => { setRegex1(e.target.value); setResult(null); }}
              onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
              placeholder="e.g. (a|b)*"
              className="w-full px-4 py-3 text-lg font-mono bg-black/5 dark:bg-white/5 border border-transparent rounded-xl focus:bg-white dark:focus:bg-black focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all text-black dark:text-white"
              spellCheck={false}
            />
          </div>

          {/* Regex 2 */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
              Regex 2 (R₂)
            </label>
            <input
              id="equiv-regex2-input"
              type="text"
              value={regex2}
              onChange={(e) => { setRegex2(e.target.value); setResult(null); }}
              onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
              placeholder="e.g. (b|a)*"
              className="w-full px-4 py-3 text-lg font-mono bg-black/5 dark:bg-white/5 border border-transparent rounded-xl focus:bg-white dark:focus:bg-black focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all text-black dark:text-white"
              spellCheck={false}
            />
          </div>
        </div>

        {/* VS divider */}
        <div className="flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-surface-100 dark:bg-surface-800 border border-black/5 dark:border-white/10 flex items-center justify-center shadow-sm">
            <span className="text-surface-500 dark:text-surface-400 text-xs font-bold">VS</span>
          </div>
        </div>

        {/* Check button */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleCheck}
          disabled={loading || !regex1.trim() || !regex2.trim()}
          id="check-equivalence-btn"
          className="w-full py-3.5 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Computing...
            </span>
          ) : (
            'Check Equivalence'
          )}
        </motion.button>

        {/* Preset pairs */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-surface-400 dark:text-surface-400 uppercase tracking-wider">
            Try these pairs:
          </span>
          <div className="flex flex-wrap gap-2">
            {PAIR_PRESETS.map((preset, i) => (
              <button
                key={i}
                onClick={() => loadPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-150 ${
                  preset.eq
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-700/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100'
                    : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700/50 text-red-600 dark:text-red-400 hover:bg-red-100'
                }`}
              >
                <span className="font-mono">{preset.r1}</span>
                <span className="mx-1 opacity-50">vs</span>
                <span className="font-mono">{preset.r2}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="px-5 py-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl text-red-600 dark:text-red-400 text-sm font-mono"
          >
            Error: {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Main result card */}
            <div className={`rounded-2xl border bg-white/70 dark:bg-[#1c1c1e]/70 backdrop-blur-xl p-8 text-center shadow-sm ${
              result.equivalent
                ? 'border-primary-500/30'
                : 'border-red-500/30'
            }`}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', bounce: 0.5 }}
                className="text-6xl mb-4"
              >
                {result.equivalent ? (
                  <svg className="w-12 h-12 text-primary-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-12 h-12 text-red-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </motion.div>
              <h3 className={`text-xl font-semibold mb-1 ${
                result.equivalent
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {result.equivalent
                  ? 'The definitions are equivalent'
                  : 'The definitions are NOT equivalent'
                }
              </h3>
              <p className="text-sm text-surface-500 dark:text-surface-400">
                {result.equivalent
                  ? 'Both regex describe exactly the same language'
                  : 'Languages are structurally divergent'
                }
              </p>
            </div>

            {/* Counterexample */}
            {!result.equivalent && result.counterexampleInfo && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-white dark:bg-surface-800/50 rounded-2xl border border-surface-200 dark:border-surface-700/50 p-6 shadow-lg"
              >
                <h4 className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider mb-3">
                  Counterexample
                </h4>
                <div className="bg-surface-50 dark:bg-surface-900/40 rounded-xl p-4 font-mono">
                  <div className="text-lg text-surface-800 dark:text-surface-200 mb-3">
                    String: "<span className="text-primary-500 font-bold">{result.counterexample}</span>"
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className={`p-3 rounded-lg ${
                      result.counterexampleInfo.acceptedBy1
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                    }`}>
                      R₁: {result.counterexampleInfo.acceptedBy1 ? 'Accepts' : 'Rejects'}
                    </div>
                    <div className={`p-3 rounded-lg ${
                      result.counterexampleInfo.acceptedBy2
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                    }`}>
                      R₂: {result.counterexampleInfo.acceptedBy2 ? 'Accepts' : 'Rejects'}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* DFA stats comparison */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700/50 p-4 shadow-md flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold text-primary-500 uppercase tracking-wider">R₁ Min-DFA Graphs</h4>
                  <div className="text-xs text-surface-500 dark:text-surface-400">
                    States: <span className="font-bold">{result.minDfa1?.states?.length || 0}</span>
                  </div>
                </div>
                <MiniGraph automaton={result.minDfa1} prefix="A" />
              </div>

              <div className="bg-white dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700/50 p-4 shadow-md flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold text-amber-500 uppercase tracking-wider">R₂ Min-DFA Graphs</h4>
                  <div className="text-xs text-surface-500 dark:text-surface-400">
                    States: <span className="font-bold">{result.minDfa2?.states?.length || 0}</span>
                  </div>
                </div>
                <MiniGraph automaton={result.minDfa2} prefix="B" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
