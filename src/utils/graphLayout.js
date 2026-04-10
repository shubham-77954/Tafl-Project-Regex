/**
 * graphLayout.js
 * 
 * Custom BFS Layered Automata Layout Engine
 * Calculates (x, y) coordinates for DFA/NFA states naturally instead of using Dagre.
 */

const NODE_WIDTH = 70;
const NODE_HEIGHT = 70;
const HORIZONTAL_SPACING = 160;
const VERTICAL_SPACING = 120;

export function automatonToGraph(automaton, prefix = 'q', options = {}) {
  const {
    highlightStates = new Set(),
    highlightEdges = new Set(),
    isDark = false,
  } = options;

  const { states, transitions, startState, acceptStates } = automaton;

  // 1. Level Assignment via BFS
  const depths = new Map();
  const queue = [{ state: startState, depth: 0 }];
  depths.set(startState, 0);

  const levels = [];

  while (queue.length > 0) {
    const { state, depth } = queue.shift();
    
    if (!levels[depth]) levels[depth] = [];
    if (!levels[depth].includes(state)) {
      levels[depth].push(state);
    }

    if (transitions.has(state)) {
      for (const targets of transitions.get(state).values()) {
        const targetSet = targets instanceof Set ? targets : new Set([targets]);
        for (const target of targetSet) {
          if (!depths.has(target)) {
            depths.set(target, depth + 1);
            queue.push({ state: target, depth: depth + 1 });
          }
        }
      }
    }
  }

  // Handle unreachable/trap states
  for (const s of states) {
    if (!depths.has(s)) {
      const maxD = Math.max(0, ...Array.from(depths.values()));
      depths.set(s, maxD + 1);
      if (!levels[maxD + 1]) levels[maxD + 1] = [];
      levels[maxD + 1].push(s);
    }
  }

  // 2. Compute Coordinates
  const nodeLayout = new Map();
  for (let d = 0; d < levels.length; d++) {
    const levelStates = levels[d] || [];
    
    // Attempt logic to prevent line crossings:
    // Sort states numerically (assists in deterministic layout)
    levelStates.sort((a, b) => String(a).localeCompare(String(b)));

    const height = levelStates.length;
    for (let i = 0; i < height; i++) {
      const state = levelStates[i];
      const x = d * HORIZONTAL_SPACING;
      const y = (i - (height - 1) / 2) * VERTICAL_SPACING;
      nodeLayout.set(state, { x, y });
    }
  }

  // 3. Build Nodes Array
  const nodes = [];
  for (const state of states) {
    const isStart = state === startState;
    const isAccept = acceptStates.has(state);
    const isHighlighted = highlightStates.has(state);

    let label = `${prefix}${state}`;
    if (automaton.stateMapping && automaton.stateMapping[state]) {
      const mapped = automaton.stateMapping[state];
      if (Array.isArray(mapped) && mapped.length <= 4) {
        label += `\n{${mapped.join(',')}}`;
      }
    }

    const { x, y } = nodeLayout.get(state);

    nodes.push({
      id: String(state),
      position: { x, y },
      data: { label, isStart, isAccept, isHighlighted },
      type: 'automataNode',
      className: [
        'automata-node',
        isAccept ? 'accept-state' : '',
        isStart ? 'start-state' : '',
        isHighlighted ? 'highlighted-state' : '',
      ].filter(Boolean).join(' '),
      style: { width: NODE_WIDTH, height: NODE_HEIGHT },
    });
  }

  // Optional: Add invisible start indicator node
  const startPos = nodeLayout.get(startState);
  if (startPos) {
    nodes.push({
      id: '__start_indicator__',
      position: {
        x: startPos.x - HORIZONTAL_SPACING * 0.6,
        y: startPos.y + NODE_HEIGHT / 2 - 5,
      },
      data: { label: '' },
      type: 'input',
      style: { width: 10, height: 10, background: 'transparent', border: 'none' },
      selectable: false,
      draggable: false,
    });
  }

  // 4. Collect Edges
  const edgeMap = new Map(); // "from->to" → [symbols]

  // First sweep: build the map
  if (transitions) {
    for (const [from, symbolMap] of transitions) {
      for (const [symbol, targets] of symbolMap) {
        const targetSet = targets instanceof Set ? targets : new Set([targets]);
        for (const to of targetSet) {
          const key = `${from}->${to}`;
          if (!edgeMap.has(key)) edgeMap.set(key, []);
          edgeMap.get(key).push(symbol);
        }
      }
    }
  }

  // Check bidirectionals
  const isBiDirectional = (from, to) => {
    return edgeMap.has(`${from}->${to}`) && edgeMap.has(`${to}->${from}`);
  };

  // 5. Build Edges Array
  const edges = [];
  
  // Start edge indicator definition
    edges.push({
      id: 'e-start-indicator',
      source: '__start_indicator__',
      target: String(startState),
      type: 'straight',
      style: { strokeWidth: 2, stroke: '#007AFF' },
      markerEnd: {
        type: 'arrowclosed',
        color: '#007AFF',
        width: 20,
        height: 20,
      },
    });

  for (const [key, symbols] of edgeMap) {
    const [fromStr, toStr] = key.split('->');
    const label = symbols.join(', ');
    const isHighlighted = highlightEdges.has(key);
    
    // Evaluate geometry properties
    const isSelfLoop = fromStr === toStr;
    const isBackEdge = depths.get(fromStr) >= depths.get(toStr) && !isSelfLoop;
    const hasBiDir = isBiDirectional(fromStr, toStr);

    edges.push({
      id: `e-${key}`,
      source: fromStr,
      target: toStr,
      label,
      // Pass complex routing info via data to custom edge
      type: 'customAutomataEdge', 
      animated: isHighlighted,
      data: {
        label,
        isSelfLoop,
        isBackEdge,
        hasBiDir,
        depthDiff: Math.abs((depths.get(fromStr) || 0) - (depths.get(toStr) || 0))
      },
      style: {
        stroke: isHighlighted ? '#007AFF' : (isDark ? '#a1a1aa' : '#6b7280'),
        strokeWidth: isHighlighted ? 2.5 : 1.8,
      },
      labelStyle: {
        fill: isHighlighted ? '#007AFF' : (isDark ? '#f2f2f7' : '#1c1c1e'),
        fontWeight: isHighlighted ? 800 : 600,
        fontSize: 12,
      },
      labelBgStyle: { fill: 'transparent' },
      markerEnd: {
        type: 'arrowclosed',
        color: isHighlighted ? '#007AFF' : (isDark ? '#a1a1aa' : '#6b7280'),
        width: 20,
        height: 20,
      },
    });
  }

  return { nodes, edges };
}
