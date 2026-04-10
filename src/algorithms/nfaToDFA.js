/**
 * nfaToDFA.js
 * 
 * Subset Construction Algorithm (a.k.a. Powerset Construction)
 * Converts a Non-deterministic Finite Automaton (NFA) into a 
 * Deterministic Finite Automaton (DFA).
 * 
 * Algorithm:
 *   1. Start with the ε-closure of the NFA start state
 *   2. For each unprocessed DFA state (which is a set of NFA states):
 *      - For each symbol in the alphabet:
 *        - Compute move(state_set, symbol) → set of NFA states reachable
 *        - Compute ε-closure of that set → new DFA state
 *        - If this DFA state is new, add it to the worklist
 *   3. A DFA state is accepting if any NFA state in it is accepting
 * 
 * Records steps for the Step-by-Step explainer.
 */

/**
 * Compute the ε-closure of a set of NFA states.
 * @param {Map} transitions - NFA transitions
 * @param {Set<number>} stateSet - Set of NFA states
 * @returns {Set<number>} - ε-closure
 */
function epsilonClosure(transitions, stateSet) {
  const closure = new Set(stateSet);
  const stack = [...stateSet];

  while (stack.length > 0) {
    const state = stack.pop();
    const symbolMap = transitions.get(state);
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

/**
 * Compute move(stateSet, symbol) — all states reachable from stateSet on symbol.
 */
function move(transitions, stateSet, symbol) {
  const result = new Set();
  for (const state of stateSet) {
    const symbolMap = transitions.get(state);
    if (symbolMap && symbolMap.has(symbol)) {
      for (const next of symbolMap.get(symbol)) {
        result.add(next);
      }
    }
  }
  return result;
}

/**
 * Create a canonical string key for a set of states (for use as Map key).
 */
function stateSetKey(stateSet) {
  return [...stateSet].sort((a, b) => a - b).join(',');
}

/**
 * Convert NFA to DFA using Subset Construction.
 * 
 * @param {object} nfa - The NFA object
 * @returns {{ dfa: object, steps: object[] }}
 */
export function nfaToDFA(nfa) {
  const steps = [];
  const alphabet = nfa.alphabet.filter(s => s !== 'ε');

  // Step 1: ε-closure of start state
  const startClosure = epsilonClosure(nfa.transitions, new Set([nfa.startState]));
  const startKey = stateSetKey(startClosure);

  steps.push({
    description: `Step 1: Compute ε-closure of start state q${nfa.startState} = {${[...startClosure].map(s => 'q' + s).join(', ')}}`,
    type: 'init',
    dfaState: startKey,
    nfaStates: [...startClosure],
  });

  // Map from state set key → DFA state ID
  const dfaStateMap = new Map();
  let dfaStateCounter = 0;
  dfaStateMap.set(startKey, dfaStateCounter++);

  // DFA transitions: dfaState → symbol → dfaState
  const dfaTransitions = new Map();
  const dfaAcceptStates = new Set();

  // Check if start state is accepting
  if ([...startClosure].some(s => nfa.acceptStates.has(s))) {
    dfaAcceptStates.add(0);
  }

  // Worklist algorithm
  const worklist = [{ key: startKey, nfaStates: startClosure }];
  const processed = new Set();

  let stepNum = 2;

  while (worklist.length > 0) {
    const { key, nfaStates } = worklist.shift();

    if (processed.has(key)) continue;
    processed.add(key);

    const dfaState = dfaStateMap.get(key);

    for (const symbol of alphabet) {
      // Compute move then ε-closure
      const moveResult = move(nfa.transitions, nfaStates, symbol);
      if (moveResult.size === 0) continue;

      const closure = epsilonClosure(nfa.transitions, moveResult);
      const closureKey = stateSetKey(closure);

      // Create new DFA state if needed
      let targetDfaState;
      if (!dfaStateMap.has(closureKey)) {
        targetDfaState = dfaStateCounter++;
        dfaStateMap.set(closureKey, targetDfaState);
        worklist.push({ key: closureKey, nfaStates: closure });

        // Check if accepting
        if ([...closure].some(s => nfa.acceptStates.has(s))) {
          dfaAcceptStates.add(targetDfaState);
        }

        steps.push({
          description: `Step ${stepNum++}: From DFA state D${dfaState} ({${[...nfaStates].map(s => 'q' + s).join(',')}}) on '${symbol}': move = {${[...moveResult].map(s => 'q' + s).join(',')}}, ε-closure = {${[...closure].map(s => 'q' + s).join(',')}} → NEW DFA state D${targetDfaState}${[...closure].some(s => nfa.acceptStates.has(s)) ? ' (accepting)' : ''}`,
          type: 'new_state',
          fromDfaState: dfaState,
          symbol,
          moveResult: [...moveResult],
          closure: [...closure],
          newDfaState: targetDfaState,
          isAccepting: [...closure].some(s => nfa.acceptStates.has(s)),
        });
      } else {
        targetDfaState = dfaStateMap.get(closureKey);

        steps.push({
          description: `Step ${stepNum++}: From DFA state D${dfaState} on '${symbol}': move = {${[...moveResult].map(s => 'q' + s).join(',')}}, ε-closure = {${[...closure].map(s => 'q' + s).join(',')}} → existing D${targetDfaState}`,
          type: 'existing_state',
          fromDfaState: dfaState,
          symbol,
          targetDfaState,
        });
      }

      // Add DFA transition
      if (!dfaTransitions.has(dfaState)) {
        dfaTransitions.set(dfaState, new Map());
      }
      dfaTransitions.get(dfaState).set(symbol, targetDfaState);
    }
  }

  // Build states list
  const dfaStates = [];
  for (let i = 0; i < dfaStateCounter; i++) {
    dfaStates.push(i);
  }

  // Build state-to-NFA-states mapping for display
  const stateMapping = {};
  for (const [key, id] of dfaStateMap) {
    stateMapping[id] = key.split(',').map(Number);
  }

  const dfa = {
    states: dfaStates,
    alphabet,
    transitions: dfaTransitions,
    startState: 0,
    acceptStates: dfaAcceptStates,
    stateMapping, // DFA state → NFA states it represents
  };

  return { dfa, steps };
}

/**
 * Simulate a DFA on an input string.
 * @returns {{ accepted: boolean, path: { state: number, symbol: string|null }[] }}
 */
export function simulateDFA(dfa, input) {
  const path = [];
  let currentState = dfa.startState;
  path.push({ state: currentState, symbol: null });

  for (const ch of input) {
    const symbolMap = dfa.transitions.get(currentState);
    if (symbolMap && symbolMap.has(ch)) {
      currentState = symbolMap.get(ch);
    } else {
      // No transition — reject (go to implicit dead state)
      return { accepted: false, path, deadAt: ch };
    }
    path.push({ state: currentState, symbol: ch });
  }

  const accepted = dfa.acceptStates.has(currentState);
  return { accepted, path };
}
