/**
 * regexToNFA.js
 * 
 * Thompson's Construction Algorithm
 * Converts a Regex AST into a Non-deterministic Finite Automaton (NFA).
 * 
 * Each NFA fragment has:
 *   - startState: number
 *   - acceptState: number (single accept state per Thompson construction)
 * 
 * The NFA is represented as:
 *   {
 *     states:       number[],
 *     alphabet:     string[],
 *     transitions:  Map<number, Map<string, Set<number>>>,  // state → symbol → set of states
 *     startState:   number,
 *     acceptStates: Set<number>,
 *   }
 * 
 * Epsilon transitions use the key 'ε'.
 * 
 * The algorithm also records each construction step for the Step-by-Step mode.
 */

let stateCounter = 0;

function newState() {
  return stateCounter++;
}

function resetStateCounter() {
  stateCounter = 0;
}

/**
 * Add a transition to the transitions map.
 */
function addTransition(transitions, from, symbol, to) {
  if (!transitions.has(from)) {
    transitions.set(from, new Map());
  }
  const symbolMap = transitions.get(from);
  if (!symbolMap.has(symbol)) {
    symbolMap.set(symbol, new Set());
  }
  symbolMap.get(symbol).add(to);
}

/**
 * Deep-clone a transitions map (for recording steps).
 */
function cloneTransitions(transitions) {
  const clone = new Map();
  for (const [state, symbolMap] of transitions) {
    const clonedSymbolMap = new Map();
    for (const [symbol, targets] of symbolMap) {
      clonedSymbolMap.set(symbol, new Set(targets));
    }
    clone.set(state, clonedSymbolMap);
  }
  return clone;
}

/**
 * Build NFA fragment from an AST node using Thompson's Construction.
 * Returns { startState, acceptState, transitions, steps }
 */
function buildNFAFragment(node, transitions, steps, alphabet) {
  switch (node.type) {
    case 'char': {
      // ── Character: s0 --a--> s1
      const s0 = newState();
      const s1 = newState();
      addTransition(transitions, s0, node.value, s1);
      alphabet.add(node.value);

      steps.push({
        description: `Character '${node.value}': Create states q${s0} and q${s1} with transition q${s0} --${node.value}--> q${s1}`,
        type: 'char',
        value: node.value,
        states: [s0, s1],
        newTransitions: [{ from: s0, symbol: node.value, to: s1 }],
        snapshot: cloneTransitions(transitions),
        startState: s0,
        acceptState: s1,
      });

      return { startState: s0, acceptState: s1 };
    }

    case 'epsilon': {
      // ── Epsilon: s0 --ε--> s1
      const s0 = newState();
      const s1 = newState();
      addTransition(transitions, s0, 'ε', s1);

      steps.push({
        description: `Epsilon (ε): Create states q${s0} and q${s1} with ε-transition q${s0} --ε--> q${s1}`,
        type: 'epsilon',
        states: [s0, s1],
        newTransitions: [{ from: s0, symbol: 'ε', to: s1 }],
        snapshot: cloneTransitions(transitions),
        startState: s0,
        acceptState: s1,
      });

      return { startState: s0, acceptState: s1 };
    }

    case 'concat': {
      // ── Concatenation: merge accept of left with start of right
      const left = buildNFAFragment(node.left, transitions, steps, alphabet);
      const right = buildNFAFragment(node.right, transitions, steps, alphabet);

      // Connect left's accept to right's start with ε-transition
      addTransition(transitions, left.acceptState, 'ε', right.startState);

      steps.push({
        description: `Concatenation: Connect q${left.acceptState} --ε--> q${right.startState}. New start: q${left.startState}, new accept: q${right.acceptState}`,
        type: 'concat',
        states: [],
        newTransitions: [{ from: left.acceptState, symbol: 'ε', to: right.startState }],
        snapshot: cloneTransitions(transitions),
        startState: left.startState,
        acceptState: right.acceptState,
      });

      return { startState: left.startState, acceptState: right.acceptState };
    }

    case 'union': {
      // ── Union: new start → (left | right) → new accept
      const s0 = newState();
      const s3 = newState();
      const left = buildNFAFragment(node.left, transitions, steps, alphabet);
      const right = buildNFAFragment(node.right, transitions, steps, alphabet);

      addTransition(transitions, s0, 'ε', left.startState);
      addTransition(transitions, s0, 'ε', right.startState);
      addTransition(transitions, left.acceptState, 'ε', s3);
      addTransition(transitions, right.acceptState, 'ε', s3);

      steps.push({
        description: `Union (|): New start q${s0} branches to q${left.startState} and q${right.startState}. Both paths merge at new accept q${s3}`,
        type: 'union',
        states: [s0, s3],
        newTransitions: [
          { from: s0, symbol: 'ε', to: left.startState },
          { from: s0, symbol: 'ε', to: right.startState },
          { from: left.acceptState, symbol: 'ε', to: s3 },
          { from: right.acceptState, symbol: 'ε', to: s3 },
        ],
        snapshot: cloneTransitions(transitions),
        startState: s0,
        acceptState: s3,
      });

      return { startState: s0, acceptState: s3 };
    }

    case 'star': {
      // ── Kleene Star: new start → child → new accept, with loops
      const s0 = newState();
      const s1 = newState();
      const child = buildNFAFragment(node.child, transitions, steps, alphabet);

      // s0 → child start (enter the loop)
      addTransition(transitions, s0, 'ε', child.startState);
      // s0 → s1 (skip — accept empty string)
      addTransition(transitions, s0, 'ε', s1);
      // child accept → child start (repeat)
      addTransition(transitions, child.acceptState, 'ε', child.startState);
      // child accept → s1 (exit loop)
      addTransition(transitions, child.acceptState, 'ε', s1);

      steps.push({
        description: `Kleene Star (*): New start q${s0} can enter loop at q${child.startState} or skip to accept q${s1}. Loop: q${child.acceptState} --ε--> q${child.startState}`,
        type: 'star',
        states: [s0, s1],
        newTransitions: [
          { from: s0, symbol: 'ε', to: child.startState },
          { from: s0, symbol: 'ε', to: s1 },
          { from: child.acceptState, symbol: 'ε', to: child.startState },
          { from: child.acceptState, symbol: 'ε', to: s1 },
        ],
        snapshot: cloneTransitions(transitions),
        startState: s0,
        acceptState: s1,
      });

      return { startState: s0, acceptState: s1 };
    }

    default:
      throw new Error(`Unknown AST node type: ${node.type}`);
  }
}

/**
 * Convert a regex AST to an NFA using Thompson's Construction.
 * 
 * @param {object} ast - The AST from regexParser
 * @returns {{ nfa: object, steps: object[] }}
 */
export function regexToNFA(ast) {
  resetStateCounter();
  const transitions = new Map();
  const steps = [];
  const alphabet = new Set();

  const fragment = buildNFAFragment(ast, transitions, steps, alphabet);

  // Collect all states
  const states = [];
  for (let i = 0; i < stateCounter; i++) {
    states.push(i);
  }

  const nfa = {
    states,
    alphabet: [...alphabet].sort(),
    transitions,
    startState: fragment.startState,
    acceptStates: new Set([fragment.acceptState]),
  };

  return { nfa, steps };
}

/**
 * Test if an NFA accepts a given string by simulating all paths.
 * Returns { accepted: boolean, path: number[][] } where path tracks state sets at each step.
 */
export function simulateNFA(nfa, input) {
  const path = [];

  // Compute epsilon closure of a set of states
  function epsilonClosure(stateSet) {
    const closure = new Set(stateSet);
    const stack = [...stateSet];
    while (stack.length > 0) {
      const state = stack.pop();
      const symbolMap = nfa.transitions.get(state);
      if (symbolMap && symbolMap.has('ε')) {
        for (const next of symbolMap.get('ε')) {
          if (!closure.has(next)) {
            closure.add(next);
            stack.push(next);
          }
        }
      }
    }
    return closure;
  }

  let currentStates = epsilonClosure(new Set([nfa.startState]));
  path.push({ states: [...currentStates], symbol: null });

  for (const ch of input) {
    const nextStates = new Set();
    for (const state of currentStates) {
      const symbolMap = nfa.transitions.get(state);
      if (symbolMap && symbolMap.has(ch)) {
        for (const next of symbolMap.get(ch)) {
          nextStates.add(next);
        }
      }
    }
    currentStates = epsilonClosure(nextStates);
    path.push({ states: [...currentStates], symbol: ch });
  }

  const accepted = [...currentStates].some(s => nfa.acceptStates.has(s));
  return { accepted, path };
}

export { addTransition, cloneTransitions };
