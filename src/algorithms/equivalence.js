/**
 * equivalence.js
 * 
 * Regex Equivalence Checker
 * 
 * Algorithm:
 *   1. Convert both regexes to minimized DFAs
 *   2. Build the product automaton of the two DFAs
 *   3. Check if the symmetric difference language is empty:
 *      - Accept states of product = (accept₁ × non-accept₂) ∪ (non-accept₁ × accept₂)
 *      - If any such state is reachable → NOT equivalent, provide counterexample
 *   4. Find counterexample via BFS if not equivalent
 */

import { parseRegex } from './regexParser.js';
import { regexToNFA } from './regexToNFA.js';
import { nfaToDFA } from './nfaToDFA.js';
import { minimizeDFA } from './minimizeDFA.js';

/**
 * Build the product automaton of two DFAs.
 * Used to check equivalence via symmetric difference.
 */
function buildProductAutomaton(dfa1, dfa2) {
  // Combine alphabets
  const alphabet = [...new Set([...dfa1.alphabet, ...dfa2.alphabet])];

  // States are pairs (s1, s2)
  const stateKey = (s1, s2) => `${s1},${s2}`;
  const parseKey = key => key.split(',').map(Number);

  const visited = new Set();
  const queue = [];
  const transitions = new Map();

  const startKey = stateKey(dfa1.startState, dfa2.startState);
  queue.push(startKey);
  visited.add(startKey);

  while (queue.length > 0) {
    const current = queue.shift();
    const [s1, s2] = parseKey(current);

    for (const sym of alphabet) {
      // Get transitions from both DFAs
      const t1Map = dfa1.transitions.get(s1);
      const t2Map = dfa2.transitions.get(s2);
      const next1 = t1Map && t1Map.has(sym) ? t1Map.get(sym) : null;
      const next2 = t2Map && t2Map.has(sym) ? t2Map.get(sym) : null;

      if (next1 === null || next2 === null) continue;

      const nextKey = stateKey(next1, next2);

      if (!transitions.has(current)) {
        transitions.set(current, new Map());
      }
      transitions.get(current).set(sym, nextKey);

      if (!visited.has(nextKey)) {
        visited.add(nextKey);
        queue.push(nextKey);
      }
    }
  }

  return { startKey, visited, transitions, dfa1, dfa2, parseKey, alphabet };
}

/**
 * Check if two regular expressions are equivalent.
 * 
 * @param {string} regex1 - First regex string
 * @param {string} regex2 - Second regex string
 * @returns {{ 
 *   equivalent: boolean, 
 *   counterexample: string|null,
 *   counterexampleInfo: object|null,
 *   dfa1: object, 
 *   dfa2: object,
 *   minDfa1: object,
 *   minDfa2: object
 * }}
 */
export function checkEquivalence(regex1, regex2) {
  // Step 1: Parse both regexes
  const ast1 = parseRegex(regex1);
  const ast2 = parseRegex(regex2);

  // Step 2: Convert to NFAs
  const { nfa: nfa1 } = regexToNFA(ast1);
  const { nfa: nfa2 } = regexToNFA(ast2);

  // Step 3: Convert to DFAs
  const { dfa: dfa1 } = nfaToDFA(nfa1);
  const { dfa: dfa2 } = nfaToDFA(nfa2);

  // Step 4: Minimize DFAs
  const { minimizedDFA: minDfa1 } = minimizeDFA(dfa1);
  const { minimizedDFA: minDfa2 } = minimizeDFA(dfa2);

  // Step 5: Build product automaton for symmetric difference
  const product = buildProductAutomaton(minDfa1, minDfa2);

  // Step 6: BFS to find a state in the symmetric difference
  // (accepted by one but not the other)
  const bfsQueue = [{ key: product.startKey, path: '' }];
  const bfsVisited = new Set([product.startKey]);

  while (bfsQueue.length > 0) {
    const { key, path } = bfsQueue.shift();
    const [s1, s2] = product.parseKey(key);

    const inAccept1 = minDfa1.acceptStates.has(s1);
    const inAccept2 = minDfa2.acceptStates.has(s2);

    // Symmetric difference: accepted by exactly one
    if (inAccept1 !== inAccept2) {
      return {
        equivalent: false,
        counterexample: path || 'ε (empty string)',
        counterexampleInfo: {
          string: path,
          acceptedBy1: inAccept1,
          acceptedBy2: inAccept2,
        },
        dfa1,
        dfa2,
        minDfa1,
        minDfa2,
      };
    }

    const transMap = product.transitions.get(key);
    if (transMap) {
      for (const [sym, nextKey] of transMap) {
        if (!bfsVisited.has(nextKey)) {
          bfsVisited.add(nextKey);
          bfsQueue.push({ key: nextKey, path: path + sym });
        }
      }
    }
  }

  // No state in symmetric difference is reachable → equivalent
  return {
    equivalent: true,
    counterexample: null,
    counterexampleInfo: null,
    dfa1,
    dfa2,
    minDfa1,
    minDfa2,
  };
}
