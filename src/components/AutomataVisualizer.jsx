/**
 * AutomataVisualizer.jsx
 *
 * Graph visualization of NFA, DFA, and Minimized DFA using React Flow.
 */

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useTheme } from '../utils/themeContext';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  BaseEdge,
  getBezierPath,
  EdgeLabelRenderer,
} from 'reactflow';
import { motion, AnimatePresence } from 'framer-motion';
import { toPng } from 'html-to-image';
import { automatonToGraph } from '../utils/graphLayout';
import { simulateNFA } from '../algorithms/regexToNFA';
import { simulateDFA } from '../algorithms/nfaToDFA';
import 'reactflow/dist/style.css';

// ── Custom Node Component ─────────────────────────────────────
function AutomataNodeComponent({ data }) {
  const { label, isAccept, isStart, isHighlighted } = data;

  return (
    <div
      className={[
        'w-[70px] h-[70px] rounded-full flex items-center justify-center text-xs font-semibold font-mono',
        'transition-all duration-300 relative select-none',
        isHighlighted
          ? 'bg-primary-500 text-white border-2 border-primary-300 shadow-lg'
          : isAccept
            ? 'bg-white dark:bg-[#2c2c2e] text-black dark:text-white border-2 border-primary-500 shadow-md'
            : 'bg-white dark:bg-[#2c2c2e] text-black dark:text-white border border-black/15 dark:border-white/25 shadow-sm',
      ].join(' ')}
    >
      <Handle type="target" position={Position.Left} className="w-0.5 h-0.5 bg-transparent border-none opacity-0" />

      {isAccept && !isHighlighted && (
        <div className="absolute inset-[4px] rounded-full border border-primary-400/60 pointer-events-none" />
      )}

      {isStart && (
        <div className="absolute -left-2 -top-2 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center shadow-lg z-10">
          <span className="text-[8px] text-white font-bold">▶</span>
        </div>
      )}

      <span className="text-center leading-tight whitespace-pre-line px-1">{label}</span>

      <Handle type="source" position={Position.Right} className="w-0.5 h-0.5 bg-transparent border-none opacity-0" />
    </div>
  );
}

const nodeTypes = { automataNode: AutomataNodeComponent };

// ── Custom Edge Component ─────────────────────────────────────
function CustomAutomataEdgeComponent({
  id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style, markerEnd, data,
}) {
  const { isSelfLoop, isBackEdge, hasBiDir, label } = data || {};

  let path, labelX, labelY;

  if (isSelfLoop) {
    const nodeCx = (sourceX + targetX) / 2;
    const nodeCy = sourceY;
    path = `M ${nodeCx - 15} ${nodeCy - 28} C ${nodeCx - 60} ${nodeCy - 90}, ${nodeCx + 60} ${nodeCy - 90}, ${nodeCx + 15} ${nodeCy - 28}`;
    labelX = nodeCx;
    labelY = nodeCy - 82;
  } else if (hasBiDir) {
  // 👇 FORCE opposite directions
  const isReverse = sourceX > targetX; // simple consistent rule

  const cx = (sourceX + targetX) / 2;
  const cy = (sourceY + targetY) / 2;

  const bow = isReverse ? 100 : -100;

  path = `M ${sourceX} ${sourceY} Q ${cx} ${cy + bow} ${targetX} ${targetY}`;
  labelX = cx;
  labelY = cy + bow / 2;
}
else if (isBackEdge) {
  // separate handling for non-bidirectional back edges
  const cx = (sourceX + targetX) / 2;
  const cy = (sourceY + targetY) / 2;

  const bow = 120 + (data.depthDiff || 0) * 20;

  path = `M ${sourceX} ${sourceY} Q ${cx} ${cy + bow} ${targetX} ${targetY}`;
  labelX = cx;
  labelY = cy + bow / 2 + 10;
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
              pointerEvents: 'none',
            }}
            className="nodrag nopan text-[11px] font-mono font-bold text-black dark:text-white bg-white dark:bg-[#1c1c1e] px-1.5 py-0.5 rounded-md shadow-sm border border-surface-200 dark:border-white/15 z-20 whitespace-nowrap"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const edgeTypes = { customAutomataEdge: CustomAutomataEdgeComponent };

const VIEW_OPTIONS = [
  { id: 'nfa', label: 'NFA' },
  { id: 'dfa', label: 'DFA' },
  { id: 'min', label: 'Min-DFA' },
];

export default function AutomataVisualizer({ nfa, dfa, minimizedDFA, regex }) {
  const [view, setView] = useState('nfa');
  const [testString, setTestString] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [highlightedStates] = useState(new Set());
  const [highlightedEdges] = useState(new Set());
  const flowRef = useRef(null);
  const { isDark } = useTheme();

  const currentAutomaton = useMemo(() => {
    switch (view) {
      case 'nfa': return nfa;
      case 'dfa': return dfa;
      case 'min': return minimizedDFA;
      default: return nfa;
    }
  }, [view, nfa, dfa, minimizedDFA]);

  const prefix = view === 'nfa' ? 'q' : view === 'dfa' ? 'D' : 'M';

  const { nodes: layoutNodes, edges: layoutEdges } = useMemo(() => {
    if (!currentAutomaton) return { nodes: [], edges: [] };
    return automatonToGraph(currentAutomaton, prefix, { highlightStates: highlightedStates, highlightEdges: highlightedEdges, isDark });
  }, [currentAutomaton, prefix, highlightedStates, highlightedEdges, isDark]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutEdges);

  useEffect(() => {
    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [layoutNodes, layoutEdges, setNodes, setEdges]);

  const handleTestString = useCallback(() => {
    if (!currentAutomaton) return;
    if (view === 'nfa') {
      setTestResult(simulateNFA(nfa, testString));
    } else {
      setTestResult(simulateDFA(view === 'dfa' ? dfa : minimizedDFA, testString));
    }
  }, [currentAutomaton, testString, view, nfa, dfa, minimizedDFA]);

  const handleExport = useCallback(() => {
    const el = document.querySelector('.react-flow');
    if (!el) return;
    toPng(el, { backgroundColor: isDark ? '#1c1c1e' : '#fafafa', quality: 1, pixelRatio: 2 })
      .then((dataUrl) => {
        const a = document.createElement('a');
        a.download = `${regex || 'automaton'}_${view}.png`;
        a.href = dataUrl;
        a.click();
      }).catch(() => {});
  }, [view, regex, isDark]);

  if (!nfa) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-20 text-center"
      >
        <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-surface-700 dark:text-surface-200 mb-2">No automaton to display</h3>
        <p className="text-surface-500 dark:text-surface-400">Enter a regex in the Builder tab and click Analyze</p>
      </motion.div>
    );
  }

  const bgColor = isDark ? '#1c1c1e' : '#fafafa';
  const gridColor = isDark ? '#3a3a3c' : '#e5e7eb';
  const controlBg = isDark ? '#2c2c2e' : '#ffffff';
  const controlBorder = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
  const minimapBg = isDark ? '#2c2c2e' : '#f9fafb';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-surface-800 dark:text-surface-100">Automata Visualization</h2>
          <p className="text-surface-500 dark:text-surface-400 mt-0.5 font-mono text-sm">
            Regex: <span className="text-primary-500">{regex}</span>
          </p>
        </div>
        <div className="flex items-center gap-1 bg-surface-100 dark:bg-[#2c2c2e] rounded-xl p-1 border border-black/5 dark:border-white/10">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => { setView(opt.id); setTestResult(null); }}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                view === opt.id
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'text-surface-600 dark:text-surface-300 hover:text-black dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Graph container */}
      <div className="rounded-2xl overflow-hidden border border-black/8 dark:border-white/10 shadow-sm">
        {/* Stats bar */}
        <div className="px-4 py-3 flex items-center gap-6 text-xs font-semibold border-b border-black/5 dark:border-white/8"
          style={{ background: isDark ? '#2c2c2e' : '#f5f5f7' }}
        >
          <span className="text-surface-500 dark:text-surface-400">
            States: <span className="text-black dark:text-white">{currentAutomaton?.states?.length || 0}</span>
          </span>
          <span className="text-surface-500 dark:text-surface-400">
            Alphabet: <span className="text-black dark:text-white font-mono">{'{' + (currentAutomaton?.alphabet?.join(', ') || '') + '}'}</span>
          </span>
          <span className="text-surface-500 dark:text-surface-400">
            Accept: <span className="text-primary-500 font-bold">{currentAutomaton?.acceptStates?.size || 0}</span>
          </span>
          <button
            onClick={handleExport}
            className="ml-auto px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
            style={{
              background: isDark ? '#3a3a3c' : '#ffffff',
              border: `1px solid ${controlBorder}`,
              color: isDark ? '#f2f2f7' : '#1c1c1e',
            }}
          >
            ↓ Export PNG
          </button>
        </div>

        {/* React Flow canvas */}
        <div ref={flowRef} style={{ height: 480, width: '100%' }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            fitViewOptions={{ padding: 0.35 }}
            minZoom={0.2}
            maxZoom={2.5}
            proOptions={{ hideAttribution: true }}
            style={{ background: bgColor }}
          >
            <Background color={gridColor} gap={24} size={1.5} style={{ opacity: 0.7 }} />
            <Controls
              showInteractive={false}
              style={{ background: controlBg, border: `1px solid ${controlBorder}`, borderRadius: 12 }}
            />
            <MiniMap
              nodeColor={(n) => n.data?.isHighlighted ? '#007AFF' : n.data?.isAccept ? '#007AFF' : (isDark ? '#48484a' : '#d1d5db')}
              style={{ background: minimapBg, border: `1px solid ${controlBorder}`, borderRadius: 12 }}
              maskColor={isDark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.04)'}
            />
          </ReactFlow>
        </div>
      </div>

      {/* String tester */}
      <div className="bg-white dark:bg-[#1c1c1e] border border-black/8 dark:border-white/10 rounded-2xl p-5 shadow-sm">
        <h3 className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-3">Test a String</h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={testString}
            onChange={(e) => setTestString(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleTestString()}
            placeholder="Enter a string to test..."
            className="flex-1 px-4 py-3 font-mono bg-surface-50 dark:bg-[#2c2c2e] border border-black/8 dark:border-white/10 rounded-xl focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all text-black dark:text-white placeholder-surface-400 dark:placeholder-surface-500"
          />
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={handleTestString}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl transition-colors"
          >
            Test
          </motion.button>
        </div>
        <AnimatePresence>
          {testResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className={`mt-3 px-4 py-3 rounded-xl font-medium flex items-center gap-2 ${
                testResult.accepted
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700/50 text-red-700 dark:text-red-300'
              }`}
            >
              <span className="text-xl">{testResult.accepted ? '✓' : '✗'}</span>
              <span>
                String &quot;<span className="font-mono">{testString || 'ε'}</span>&quot; is{' '}
                <strong>{testResult.accepted ? 'ACCEPTED' : 'REJECTED'}</strong>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-6 text-sm text-surface-500 dark:text-surface-400 px-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full border border-black/15 dark:border-white/25 bg-white dark:bg-[#2c2c2e]" />
          <span>Regular State</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full border-2 border-primary-500 bg-white dark:bg-[#2c2c2e] relative">
            <div className="absolute inset-[3px] rounded-full border border-primary-400/60" />
          </div>
          <span>Accept State</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-primary-500 rounded-full" />
          <span>Start State (▶ marker)</span>
        </div>
      </div>
    </motion.div>
  );
}
