// tests/eth.test.mjs -- this.wallet/eth: BIP44 accounts, index state and the gap limit, networks, RPC order.
// Run: npm test (node --test tests/)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIP44_ACCOUNT_PATH, bip44Path, generateMnemonic, isValidMnemonic, deriveAccounts, deriveAccount,
  GAP_LIMIT, initialIndexState, visibleIndexes, nextAccount, hideIndex, showIndex, longestGap, gapWarning,
  defaultNetworks, DEFAULT_TESTNET, RPCS, isTestnet, proxyUrl, rpcCandidates,
} from '../src/types/eth/index.js';

const ABANDON = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

test('BIP44 path m/44\'/60\'/0\'/0/i', () => {
  assert.equal(BIP44_ACCOUNT_PATH, "m/44'/60'/0'/0");
  assert.equal(bip44Path(0), "m/44'/60'/0'/0/0");
  assert.equal(bip44Path(2), "m/44'/60'/0'/0/2");
  assert.throws(() => bip44Path(-1));
  assert.throws(() => bip44Path(1.5));
});

test('known vector: "abandon ... about" at index 0, 1, 2', () => {
  assert.equal(deriveAccount(ABANDON, 0).address, '0x9858EfFD232B4033E47d90003D41EC34EcaEda94');
  const three = deriveAccounts(ABANDON, [0, 1, 2]);
  assert.deepEqual(three.map((a) => a.address), [
    '0x9858EfFD232B4033E47d90003D41EC34EcaEda94',
    '0x6Fac4D18c912343BF86fa7049364Dd4E424Ab9C0',
    '0xb6716976A3ebe8D39aCEB04372f22Ff8e6802D7A',
  ]);
  assert.deepEqual(three.map((a) => a.path), ["m/44'/60'/0'/0/0", "m/44'/60'/0'/0/1", "m/44'/60'/0'/0/2"]);
});

test('derivation returns public data only: { index, path, address }', () => {
  for (const a of deriveAccounts(ABANDON, [0, 7])) assert.deepEqual(Object.keys(a).sort(), ['address', 'index', 'path']);
  assert.equal(deriveAccount(ABANDON, 5).address, deriveAccounts(ABANDON, [3, 5])[1].address, 'an index does not depend on the others');
});

test('random phrases: 24 (default) or 12 valid words, never repeated', () => {
  const p = generateMnemonic();
  assert.equal(p.split(' ').length, 24);
  assert.equal(isValidMnemonic(p), true);
  assert.equal(generateMnemonic(12).split(' ').length, 12);
  assert.notEqual(generateMnemonic(), p);
  assert.equal(isValidMnemonic(ABANDON), true);
  assert.equal(isValidMnemonic(ABANDON.replace(/about$/, 'abandon')), false, 'bad checksum');
  assert.equal(isValidMnemonic(''), false);
  assert.throws(() => generateMnemonic(18));
  assert.deepEqual(deriveAccounts(p, [0, 1]), deriveAccounts(p, [0, 1]), 'same phrase, same addresses');
});

test('index state: + Add, hide never reused, show again', () => {
  let s = initialIndexState();
  assert.deepEqual(visibleIndexes(s), [0]);
  s = nextAccount(s).state;
  const added = nextAccount(s);
  assert.equal(added.index, 2);
  s = added.state;
  assert.deepEqual(visibleIndexes(s), [0, 1, 2]);
  s = hideIndex(s, 1);
  assert.deepEqual(visibleIndexes(s), [0, 2]);
  assert.equal(nextAccount(s).index, 3, 'a hidden index is never reissued');
  assert.deepEqual(hideIndex(s, 9), s, 'an index not issued yet cannot be hidden');
  assert.deepEqual(hideIndex(s, 1), s, 'hiding twice changes nothing');
  assert.deepEqual(visibleIndexes(showIndex(s, 1)), [0, 1, 2], 'show the same index again');
});

test('gap limit 20: warns at 20 consecutive hidden/unused, not at 19', () => {
  const many = (next, hidden = []) => ({ next, hidden });
  assert.equal(GAP_LIMIT, 20);
  assert.equal(longestGap(many(19), new Set()), 19);
  assert.equal(gapWarning(many(19), new Set()), false);
  assert.equal(longestGap(many(20), new Set()), 20);
  assert.equal(gapWarning(many(20), new Set()), true);
  assert.equal(gapWarning(many(20), new Set([0])), false, 'index 0 used: the run after it is 19');
  assert.equal(gapWarning(many(21), new Set([0])), true);
  const hidden20 = Array.from({ length: 20 }, (_, i) => i);
  assert.equal(gapWarning(many(25, hidden20), new Set([20, 21, 22, 23, 24])), true, 'hidden counts as a gap');
  assert.equal(gapWarning(many(30), new Set([5, 10, 15, 20, 25])), false);
});

test('networks: Sepolia replaces Goerli and is the default testnet', () => {
  assert.equal('goerli' in defaultNetworks, false);
  assert.equal('goerli' in RPCS, false);
  assert.equal(DEFAULT_TESTNET, 'sepolia');
  assert.equal(defaultNetworks.sepolia.chainId, 11155111);
  assert.ok(RPCS.sepolia.length > 0);
  assert.deepEqual([isTestnet(defaultNetworks.sepolia), isTestnet(defaultNetworks.bnbTestnet), isTestnet(defaultNetworks.mainnet), isTestnet(defaultNetworks.bnb)], [true, true, false, false]);
  assert.equal(isTestnet({ chainId: 97 }), true, 'a known testnet chainId without a flag');
});

test('RPC order: proxy first, then the network rpcUrl, then public RPCs (fallback), never a key template', () => {
  assert.equal(proxyUrl('http://127.0.0.1:7878/rpc', 'mainnet'), 'http://127.0.0.1:7878/rpc?chain=mainnet');
  assert.equal(proxyUrl('http://h/rpc?x=1', 'sepolia'), 'http://h/rpc?x=1&chain=sepolia');
  const c = rpcCandidates('mainnet', defaultNetworks.mainnet, { proxyBase: 'http://127.0.0.1:7878/rpc' });
  assert.deepEqual(c[0], { url: 'http://127.0.0.1:7878/rpc?chain=mainnet', route: 'proxy', fallback: false });
  assert.deepEqual(c[1], { url: defaultNetworks.mainnet.rpcUrl, route: 'network', fallback: true });
  assert.ok(c.slice(2).length > 0 && c.slice(2).every((x) => x.route === 'public' && x.fallback));
  assert.ok(c.every((x) => !x.url.includes('{')), 'no unfilled key templates');
  assert.equal(new Set(c.map((x) => x.url)).size, c.length, 'no duplicates');
  const noProxy = rpcCandidates('mainnet', defaultNetworks.mainnet);
  assert.equal(noProxy[0].route, 'network');
  assert.deepEqual(rpcCandidates('infuraMainnet', defaultNetworks.infuraMainnet), [], 'a key-only network has nothing to read from');
  assert.equal(rpcCandidates('x', { proxyBase: 'http://p/rpc' })[0].url, 'http://p/rpc?chain=x', "the network's own proxyBase wins");
  assert.deepEqual(rpcCandidates('mainnet', { rpcUrl: 'https://a' }, { publicRpcs: { mainnet: ['https://b'] } }).map((x) => x.url), ['https://a', 'https://b']);
});

test('importing the package has no side effects (no window.wallet, no random key)', async () => {
  globalThis.window = {};
  const mod = await import('../index.js');
  assert.equal(globalThis.window.wallet, undefined);
  assert.equal(typeof mod.exposeDevWallet, 'function');
  const target = {};
  const w = mod.exposeDevWallet({ type: 'ethereum' }, target);
  assert.equal(target.wallet, w);
  assert.equal(typeof w.help, 'function');
  assert.equal(typeof mod.eth.deriveAccounts, 'function');
  delete globalThis.window;
});
