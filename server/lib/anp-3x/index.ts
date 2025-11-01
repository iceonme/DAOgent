/**
 * ANP-3x: Web3 Extensions for Agent Network Protocol
 * 
 * This module extends the standard ANP 1.0 with Web3-specific capabilities:
 * - Wallet management (Ethereum/Base)
 * - Capability negotiation
 * - Future: Agent Name Service (ANS), On-chain activity logging
 * 
 * Design principles:
 * - ✅ Backward compatible with ANP 1.0
 * - ✅ Optional extensions (won't break standard ANP agents)
 * - ✅ Graceful degradation
 * 
 * Version: 0.1.0-alpha
 * Based on: ANP 1.0
 * 
 * NOTE: This module can be extracted into an independent npm package
 * (@daogent/anp-3x-sdk) in the future with minimal changes.
 */

export { WalletExtension, walletExtension } from "./wallet-extension";
export { CapabilitiesManager, capabilitiesManager } from "./capabilities";

export type { WalletInfo, SignMessageParams, SendTransactionParams } from "./wallet-extension";
export type { ANP3xCapabilities } from "./capabilities";

/**
 * Extension capability identifiers
 */
export const ANP3X_EXTENSIONS = {
  WALLET: "anp-3x:wallet",
  WALLET_ETH: "anp-3x:wallet:eth",
  WALLET_BASE: "anp-3x:wallet:base",
} as const;

/**
 * ANP-3x version
 */
export const ANP3X_VERSION = "0.1.0-alpha";
