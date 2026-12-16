// src/types/eth/rpc.js
// by suiGn - neurons.me
//
// Which RPC endpoints to try for a network, in order:
//   1. the wallet.crate proxy (cfg.proxyBase, or a configured proxy URL) -- /rpc?chain=<network>
//   2. the network's own rpcUrl                                   -- fallback
//   3. the public RPC list (rpcs.js)                              -- fallback
// A URL that still needs a provider key filled in ({INFURA_KEY}, {ALCHEMY_KEY}) is never returned.

import { RPCS } from './rpcs.js';

const TESTNET_CHAIN_IDS = [5, 97, 17000, 11155111, 80002, 421614];

/**
 * @param {{ testnet?: boolean, chainId?: number }} cfg - a network entry
 * @returns {boolean} its own flag, else a known testnet chainId
 */
export function isTestnet(cfg) {
  return cfg?.testnet ?? TESTNET_CHAIN_IDS.includes(cfg?.chainId ?? -1);
}

/**
 * The proxy rule (same as the ethereum handler's proxyBase): <base>?chain=<network>.
 * @param {string} proxyBase - e.g. http://127.0.0.1:7878/rpc
 * @param {string} network
 * @returns {string}
 */
export function proxyUrl(proxyBase, network) {
  const base = String(proxyBase);
  return base + (base.includes('?') ? '&' : '?') + 'chain=' + encodeURIComponent(network);
}

/**
 * @param {string} network - network name (key of defaultNetworks)
 * @param {object} cfg - the network entry
 * @param {{ proxyBase?: string|null, publicRpcs?: Record<string, string[]>|null }} [opts]
 * @returns {{ url: string, route: 'proxy'|'network'|'public', fallback: boolean }[]}
 */
export function rpcCandidates(network, cfg, { proxyBase = null, publicRpcs = RPCS } = {}) {
  const out = [];
  const proxy = cfg?.proxyBase || proxyBase;
  if (proxy) out.push({ url: proxyUrl(proxy, network), route: 'proxy', fallback: false });
  const push = (url, route) => {
    if (url && !url.includes('{') && !out.some((c) => c.url === url)) out.push({ url, route, fallback: true });
  };
  push(cfg?.rpcUrl, 'network');
  for (const url of publicRpcs?.[network] ?? []) push(url, 'public');
  return out;
}
