// src/types/eth/bip44.js
// by suiGn - neurons.me
//
// Standard BIP39/BIP44 Ethereum accounts: ONE random BIP39 phrase owned by the wallet, and accounts derived from it at
// m/44'/60'/0'/0/<index> -- the same path, and so the same addresses, as MetaMask and every standard wallet.
//
// The phrase is NOT derived from the .me root: it is random and independent of the .me identity (rotating a .me password
// or identity moves no address). .me only keeps it, encrypted, and gives it back on recovery.
// All curve and word-list work is ethers v6 (Mnemonic, HDNodeWallet). Derivation returns { index, path, address } only:
// no private key and no HD node ever leaves this module.

import { HDNodeWallet, Mnemonic } from 'ethers';

/** The BIP44 account node for Ethereum (coin 60, account 0, external chain 0); an account index is its child. */
export const BIP44_ACCOUNT_PATH = "m/44'/60'/0'/0";

/**
 * @param {number} index - account index (non-negative integer)
 * @returns {string} its BIP44 path, e.g. m/44'/60'/0'/0/2
 */
export function bip44Path(index) {
  if (!Number.isInteger(index) || index < 0) throw new Error('Account index must be a non-negative integer');
  return BIP44_ACCOUNT_PATH + '/' + index;
}

/**
 * A new random BIP39 phrase. The caller keeps it (in .me, encrypted); this module stores nothing.
 * @param {12|24} [words=24] - 24 words = 256 bits of entropy, 12 words = 128 bits
 * @returns {string}
 */
export function generateMnemonic(words = 24) {
  if (words !== 12 && words !== 24) throw new Error('A phrase has 12 or 24 words');
  const entropy = new Uint8Array(words === 24 ? 32 : 16);
  globalThis.crypto.getRandomValues(entropy);
  return Mnemonic.fromEntropy(entropy).phrase;
}

/**
 * @param {string} phrase
 * @returns {boolean} whether it is a valid BIP39 phrase (word list and checksum)
 */
export function isValidMnemonic(phrase) {
  return typeof phrase === 'string' && Mnemonic.isValidMnemonic(phrase);
}

/**
 * The accounts of a phrase at the given indexes.
 * @param {string} phrase - BIP39 phrase
 * @param {number[]} indexes
 * @returns {{ index: number, path: string, address: string }[]} -- public data only, never a key
 */
export function deriveAccounts(phrase, indexes) {
  const account = HDNodeWallet.fromMnemonic(Mnemonic.fromPhrase(phrase), BIP44_ACCOUNT_PATH);
  return indexes.map((index) => ({ index, path: bip44Path(index), address: account.deriveChild(index).address }));
}

/**
 * @param {string} phrase
 * @param {number} index
 * @returns {{ index: number, path: string, address: string }}
 */
export function deriveAccount(phrase, index) {
  return deriveAccounts(phrase, [index])[0];
}
