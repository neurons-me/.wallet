/**
 * @module this.wallet
 * @description
 * Universal module for crypto wallet operations.
 * Works both in browser and Node.js environments.
 */
import Wallet, { exposeDevWallet } from './src/wallet.js';
export default Wallet;
export { Wallet, exposeDevWallet };
export * as eth from './src/types/eth/index.js';
