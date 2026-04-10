/**
 * minimizeDFA.js
 * 
 * DFA Minimization using Hopcroft's Algorithm (Table-Filling variant).
 * 
 * Algorithm:
 *   1. Remove unreachable states
 *   2. Initialize partition: P = { accepting_states, non_accepting_states }
 *   3. Refine partitions:
 *      - For each group in the partition and each symbol:
 *        - Split the group if states in it transition to different groups
 *      - Repeat until no more splits occur
 *   4. Build minimized DFA from the final partition
 * 
 * Records steps for the Step-by-Step explainer.
 */

/**
 * Find all reachable states from the start state via BFS.
 */
function findReachableStates(dfa) {
  const visited = new Set();
  const queue = [dfa.startState];
  visited.add(dfa.startState);

  while (queue.length > 0) {
    const state = queue.shift();
    const symbolMap = dfa.transitions.get(state);
    if (symbolMap) {
      for (const [, target] of symbolMap) {
        if (!visited.has(target)) {
          visited.add(target);
          queue.push(target);
        }
      }
    }
  }

  return visited;
}

/**
 * Minimize a DFA using partition refinement (Hopcroft-style).
 * 
 * @param {object} dfa - DFA object from nfaToDFA
 * @returns {{ minimizedDFA: object, steps: object[] }}
 */
export function minimizeDFA(dfa) {
  const steps = [];

  // Step 1: Remove unreachable states
  const reachable = findReachableStates(dfa);
  const removedStates = dfa.states.filter(s => !reachable.has(s));

  steps.push({
    description: `Step 1: Remove unreachable states. Reachable: {${[...reachable].map(s => 'D' + s).join(', ')}}${removedStates.length > 0 ? `. Removed: {${removedStates.map(s => 'D' + s).join(', ')}}` : '. All states are reachable.'}`,
    type: 'remove_unreachable',
    reachable: [...reachable],
    removed: removedStates,
  });

  const states = [...reachable];
  const alphabet = dfa.alphabet;

  // Build a complete transition function (add dead/trap state if needed)
  // Check if any state is missing transitions
  let needsDeadState = false;
  for (const state of states) {
    for (const sym of alphabet) {
      const symbolMap = dfa.transitions.get(state);
      if (!symbolMap || !symbolMap.has(sym)) {
        needsDeadState = true;
        break;
      }
    }
    if (needsDeadState) break;
  }

  let deadState = null;
  const augmentedStates = [...states];
  const augmentedTransitions = new Map();

  // Clone transitions
  for (const [state, symbolMap] of dfa.transitions) {
    if (!reachable.has(state)) continue;
    const cloned = new Map();
    for (const [sym, target] of symbolMap) {
      if (reachable.has(target)) {
        cloned.set(sym, target);
      }
    }
    augmentedTransitions.set(state, cloned);
  }

  if (needsDeadState) {
    deadState = Math.max(...states) + 1;
    augmentedStates.push(deadState);
    const deadMap = new Map();
    for (const sym of alphabet) {
      deadMap.set(sym, deadState); // dead state loops to itself
    }
    augmentedTransitions.set(deadState, deadMap);

    // Fill missing transitions to dead state
    for (const state of states) {
      if (!augmentedTransitions.has(state)) {
        augmentedTransitions.set(state, new Map());
      }
      for (const sym of alphabet) {
        if (!augmentedTransitions.get(state).has(sym)) {
          augmentedTransitions.get(state).set(sym, deadState);
        }
      }
    }

    steps.push({
      description: `Added dead/trap state D${deadState} for completeness (missing transitions now go to trap state).`,
      type: 'add_dead_state',
      deadState,
    });
  }

  // Step 2: Initialize partition
  const acceptStatesInReachable = new Set([...dfa.acceptStates].filter(s => reachable.has(s)));
  const nonAcceptStates = augmentedStates.filter(s => !acceptStatesInReachable.has(s));
  const acceptArr = [...acceptStatesInReachable];

  let partition = [];
  if (acceptArr.length > 0) partition.push(acceptArr);
  if (nonAcceptStates.length > 0) partition.push(nonAcceptStates);

  steps.push({
    description: `Step 2: Initial partition — P₀ = { {${acceptArr.map(s => 'D' + s).join(',')}}, {${nonAcceptStates.map(s => 'D' + s).join(',')}} }`,
    type: 'init_partition',
    partition: partition.map(g => [...g]),
  });

  // Step 3: Refine partitions
  let changed = true;
  let iteration = 0;

  // Helper: find which group a state belongs to
  function findGroup(state, part) {
    for (let i = 0; i < part.length; i++) {
      if (part[i].includes(state)) return i;
    }
    return -1;
  }

  while (changed) {
    changed = false;
    const newPartition = [];
    iteration++;

    for (const group of partition) {
      if (group.length <= 1) {
        newPartition.push(group);
        continue;
      }

      // Try to split this group
      const subgroups = new Map(); // signature → [states]

      for (const state of group) {
        // Build a signature: for each symbol, which group does the transition go to?
        const sig = alphabet.map(sym => {
          const symbolMap = augmentedTransitions.get(state);
          const target = symbolMap ? symbolMap.get(sym) : undefined;
          return target !== undefined ? findGroup(target, partition) : -1;
        }).join(',');

        if (!subgroups.has(sig)) {
          subgroups.set(sig, []);
        }
        subgroups.get(sig).push(state);
      }

      for (const subgroup of subgroups.values()) {
        newPartition.push(subgroup);
      }

      if (subgroups.size > 1) {
        changed = true;
        steps.push({
          description: `Iteration ${iteration}: Split group {${group.map(s => 'D' + s).join(',')}} into ${subgroups.size} subgroups: ${[...subgroups.values()].map(sg => `{${sg.map(s => 'D' + s).join(',')}}`).join(', ')}`,
          type: 'split',
          originalGroup: [...group],
          subgroups: [...subgroups.values()].map(sg => [...sg]),
        });
      }
    }

    partition = newPartition;
  }

  steps.push({
    description: `Final partition: { ${partition.map(g => `{${g.map(s => 'D' + s).join(',')}}`).join(', ')} }`,
    type: 'final_partition',
    partition: partition.map(g => [...g]),
  });

  // Step 4: Build minimized DFA
  // Each partition group → one state in minimized DFA
  const groupOf = new Map(); // original state → group index
  for (let i = 0; i < partition.length; i++) {
    for (const state of partition[i]) {
      groupOf.set(state, i);
    }
  }

  const minStates = [];
  const minTransitions = new Map();
  const minAcceptStates = new Set();
  let minStartState = groupOf.get(dfa.startState);

  for (let i = 0; i < partition.length; i++) {
    // Skip groups that only contain the dead state (if it was added)
    if (deadState !== null && partition[i].length === 1 && partition[i][0] === deadState) {
      continue;
    }
    minStates.push(i);

    // Use the first state in the group as representative
    const rep = partition[i][0];
    const symbolMap = augmentedTransitions.get(rep);
    if (symbolMap) {
      const minSymbolMap = new Map();
      for (const [sym, target] of symbolMap) {
        const targetGroup = groupOf.get(target);
        // Skip transitions to dead state group
        if (deadState !== null && partition[targetGroup].length === 1 && partition[targetGroup][0] === deadState) {
          continue;
        }
        minSymbolMap.set(sym, targetGroup);
      }
      if (minSymbolMap.size > 0) {
        minTransitions.set(i, minSymbolMap);
      }
    }

    // Check if accepting
    if (partition[i].some(s => acceptStatesInReachable.has(s))) {
      minAcceptStates.add(i);
    }
  }

  // Build state mapping for display
  const stateMapping = {};
  for (let i = 0; i < partition.length; i++) {
    stateMapping[i] = partition[i];
  }

  const minimizedDFA = {
    states: minStates,
    alphabet,
    transitions: minTransitions,
    startState: minStartState,
    acceptStates: minAcceptStates,
    stateMapping, // min state → original DFA states
  };

  steps.push({
    description: `Minimized DFA: ${minStates.length} states, start: M${minStartState}, accepting: {${[...minAcceptStates].map(s => 'M' + s).join(',')}}`,
    type: 'result',
    stateCount: minStates.length,
  });

  return { minimizedDFA, steps };
}
