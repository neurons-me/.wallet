// src/types/eth/index.js
// by suiGn - neurons.me
//
// this.wallet/eth -- the Ethereum profile as pure modules: networks, RPC lists and resolver, BIP44 accounts, index state.
// Importing it has no side effects.

export { defaultNetworks, DEFAULT_TESTNET } from './ethereum_default_networks.js';
export { RPCS } from './rpcs.js';
export { isTestnet, proxyUrl, rpcCandidates } from './rpc.js';
export { BIP44_ACCOUNT_PATH, bip44Path, generateMnemonic, isValidMnemonic, deriveAccounts, deriveAccount } from './bip44.js';
export { GAP_LIMIT, initialIndexState, visibleIndexes, nextAccount, hideIndex, showIndex, longestGap, gapWarning } from './accounts.js';
