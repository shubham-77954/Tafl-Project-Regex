/**
 * stringGenerator.js
 * 
 * Generate valid strings accepted by an automaton using BFS traversal.
 * 
 * Algorithm:
 *   - BFS from the start state of the DFA/NFA
 *   - At each state, try each symbol in the alphabet
 *   - If we reach an accept state, the path string is valid
 *   - Respect max length and max count constraints
 *   - Uses DFA for efficiency (deterministic, no backtracking)
 */

/**
 * Generate strings accepted by a DFA.
 * Uses BFS to enumerate strings in order of length.
 * 
 * @param {object} dfa - DFA object
 * @param {number} maxLength - Maximum string length
 * @param {number} maxCount - Maximum number of strings to generate
 * @returns {string[]} - Array of accepted strings
 */
export function generateStrings(dfa, maxLength = 8, maxCount = 50) {
  const results = [];
  const alphabet = dfa.alphabet;

  // BFS queue: each element is { state, string }
  const queue = [{ state: dfa.startState, str: '' }];

  // Track visited (state, length) to avoid infinite loops
  // But we allow revisiting states with different string lengths
  const visited = new Map(); // state → set of lengths visited

  while (queue.length > 0 && results.length < maxCount) {
    const { state, str } = queue.shift();

    // Check if this state is accepting → valid string found
    if (dfa.acceptStates.has(state)) {
      // Avoid duplicates
      if (!results.includes(str)) {
        results.push(str);
      }
    }

    // Don't exceed max length
    if (str.length >= maxLength) continue;

    // Try each symbol
    for (const sym of alphabet) {
      const transMap = dfa.transitions.get(state);
      if (transMap && transMap.has(sym)) {
        const nextState = transMap.get(sym);
        const nextStr = str + sym;

        // Check if we've visited this state at this length before
        if (!visited.has(nextState)) {
          visited.set(nextState, new Set());
        }
        if (!visited.get(nextState).has(nextStr.length)) {
          visited.get(nextState).add(nextStr.length);
          queue.push({ state: nextState, str: nextStr });
        }
      }
    }
  }

  return results;
}

/**
 * Generate strings from an NFA (less efficient but works for NFA visualization).
 * Explores all possible paths through the NFA.
 * 
 * @param {object} nfa - NFA object
 * @param {number} maxLength - Maximum string length
 * @param {number} maxCount - Maximum number of strings
 * @returns {string[]} - Array of accepted strings
 */
export function generateStringsFromNFA(nfa, maxLength = 6, maxCount = 30) {
  const results = new Set();
  const alphabet = nfa.alphabet.filter(s => s !== 'ε');

  // Epsilon closure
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

  // BFS with state sets
  const startStates = epsilonClosure(new Set([nfa.startState]));
  const queue = [{ states: startStates, str: '' }];
  const visited = new Set();

  function stateSetKey(ss) {
    return [...ss].sort((a, b) => a - b).join(',');
  }

  while (queue.length > 0 && results.size < maxCount) {
    const { states, str } = queue.shift();

    // Check if any current state is accepting
    for (const s of states) {
      if (nfa.acceptStates.has(s)) {
        results.add(str);
        break;
      }
    }

    if (str.length >= maxLength) continue;

    for (const sym of alphabet) {
      const nextStates = new Set();
      for (const state of states) {
        const symbolMap = nfa.transitions.get(state);
        if (symbolMap && symbolMap.has(sym)) {
          for (const next of symbolMap.get(sym)) {
            nextStates.add(next);
          }
        }
      }

      if (nextStates.size === 0) continue;

      const closure = epsilonClosure(nextStates);
      const key = stateSetKey(closure) + ':' + (str.length + 1);

      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ states: closure, str: str + sym });
      }
    }
  }

  return [...results];
}
