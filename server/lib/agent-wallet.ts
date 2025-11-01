import { ethers } from "ethers";

// DEPRECATED: Global Agent Wallet (Singleton Pattern)
// This file is now DEPRECATED - use ANP3xAgent class instead
// Each Agent now has its own isolated wallet managed by ANP3xAgent
//
// Legacy usage: This wallet was used by the agent to:
// 1. Deploy contracts (Safe multisig, ERC20 tokens)
// 2. Sign transactions on behalf of the DAO
// 3. Interact with blockchain

class AgentWalletManager {
  private wallet: ethers.HDNodeWallet | ethers.Wallet | null = null;
  private isInitialized = false;

  /**
   * Initialize the Agent wallet from environment variable or generate new one
   */
  async initialize(): Promise<{ address: string; needsSecret: boolean; privateKey?: string }> {
    if (this.isInitialized && this.wallet) {
      return { 
        address: this.wallet.address, 
        needsSecret: false 
      };
    }

    const privateKey = process.env.AGENT_MASTER_PRIVATE_KEY;

    if (privateKey) {
      // Load existing wallet from environment
      try {
        this.wallet = new ethers.Wallet(privateKey);
        this.isInitialized = true;
        console.log(`✅ Agent wallet loaded: ${this.wallet.address}`);
        return { 
          address: this.wallet.address, 
          needsSecret: false 
        };
      } catch (error) {
        console.error("❌ Invalid AGENT_MASTER_PRIVATE_KEY in environment");
        throw new Error("Invalid private key in environment variable");
      }
    } else {
      // Generate new wallet and return private key for user to store
      const newWallet = ethers.Wallet.createRandom();
      this.wallet = newWallet;
      this.isInitialized = true;

      console.warn("⚠️  AGENT_MASTER_PRIVATE_KEY not found in environment");
      console.warn("⚠️  Generated new Agent wallet");
      console.warn(`⚠️  Address: ${newWallet.address}`);
      console.warn("⚠️  Please add the following to Replit Secrets:");
      console.warn(`⚠️  Key: AGENT_MASTER_PRIVATE_KEY`);
      console.warn(`⚠️  Value: ${newWallet.privateKey}`);

      return { 
        address: newWallet.address, 
        needsSecret: true,
        privateKey: newWallet.privateKey 
      };
    }
  }

  /**
   * Get the Agent wallet instance
   */
  getWallet(): ethers.HDNodeWallet | ethers.Wallet {
    if (!this.wallet) {
      throw new Error("Agent wallet not initialized. Call initialize() first.");
    }
    return this.wallet;
  }

  /**
   * Get the Agent wallet address
   */
  getAddress(): string {
    if (!this.wallet) {
      throw new Error("Agent wallet not initialized. Call initialize() first.");
    }
    return this.wallet.address;
  }

  /**
   * Check if wallet is initialized
   */
  isReady(): boolean {
    return this.isInitialized && this.wallet !== null;
  }

  /**
   * Sign a message with Agent wallet
   */
  async signMessage(message: string): Promise<string> {
    const wallet = this.getWallet();
    return wallet.signMessage(message);
  }

  /**
   * Sign a transaction with Agent wallet
   */
  async signTransaction(transaction: ethers.TransactionRequest): Promise<string> {
    const wallet = this.getWallet();
    return wallet.signTransaction(transaction);
  }
}

// Export singleton instance
export const agentWallet = new AgentWalletManager();