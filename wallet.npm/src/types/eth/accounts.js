// src/types/eth/accounts.js
// by suiGn - neurons.me
//
// Which account indexes exist and which are hidden: { next, hidden[] }.
// PRIVATE and it needs a backup: it holds no secret, but losing it loses which accounts were handed out (and the gap that
// standard wallets see on recovery). It lives in .me beside the phrase. Pure functions: every change returns a new state.
//
//   + Add     the next index -- never a hidden one (an index is issued once; hiding does not free it)
//   hide      out of view, still derivable, its index never reissued
//   show      a hidden index again (the same address, with its public history)

/** BIP44's gap limit: standard wallets recovering a phrase stop scanning after this many consecutive unused accounts. */
export const GAP_LIMIT = 20;

/** @returns {{ next: number, hidden: number[] }} a wallet with account #0 */
export function initialIndexState() {
  return { next: 1, hidden: [] };
}

/**
 * @param {{ next: number, hidden: number[] }} state
 * @returns {number[]} the indexes handed out and not hidden
 */
export function visibleIndexes(state) {
  return Array.from({ length: state.next }, (_, i) => i).filter((i) => !state.hidden.includes(i));
}

/**
 * @param {{ next: number, hidden: number[] }} state
 * @returns {{ state: { next: number, hidden: number[] }, index: number }} the new state and the index it issued
 */
export function nextAccount(state) {
  return { state: { ...state, next: state.next + 1 }, index: state.next };
}

/**
 * @param {{ next: number, hidden: number[] }} state
 * @param {number} index
 */
export function hideIndex(state, index) {
  return index < state.next && !state.hidden.includes(index) ? { ...state, hidden: [...state.hidden, index] } : state;
}

/**
 * @param {{ next: number, hidden: number[] }} state
 * @param {number} index
 */
export function showIndex(state, index) {
  return { ...state, hidden: state.hidden.filter((h) => h !== index) };
}

/**
 * The longest run of consecutive issued indexes that are hidden or unused.
 * @param {{ next: number, hidden: number[] }} state
 * @param {Set<number>} used - indexes known to have activity (e.g. a transaction count above 0)
 * @returns {number}
 */
export function longestGap(state, used) {
  let best = 0;
  let run = 0;
  for (let i = 0; i < state.next; i += 1) {
    run = state.hidden.includes(i) || !used.has(i) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * Whether a run reaches GAP_LIMIT: past it, a standard wallet recovering the phrase may not find later accounts.
 * @param {{ next: number, hidden: number[] }} state
 * @param {Set<number>} used
 * @returns {boolean}
 */
export function gapWarning(state, used) {
  return longestGap(state, used) >= GAP_LIMIT;
}
