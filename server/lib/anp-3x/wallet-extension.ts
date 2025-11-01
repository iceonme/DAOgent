import { ethers } from "ethers";

/**
 * ANP-3x Wallet Extension
 * Provides Web3 wallet capabilities for ANP agents
 * 
 * NOTE: This module is designed to be stateless and could be extracted
 * into an independent npm package (@daogent/anp-3x-sdk) in the future.
 * 
 * See server/agents/anp3x-agent.ts and server/agents/daogent.ts for usage examples.
 */

export interface WalletInfo {
  address: string;
  networks: string[];
  supportedTokens: string[];
  publicKey?: string;
}

export interface SignMessageParams {
  message: string;
}

export interface SendTransactionParams {
  to: string;
  value: string;
  data?: string;
  network?: string;
}

export class WalletExtension {
  private network: string;
  private wallet: ethers.HDNodeWallet | ethers.Wallet;

  constructor(network: string, wallet: ethers.HDNodeWallet | ethers.Wallet) {
    if (!wallet) {
      throw new Error(
        "WalletExtension requires a wallet instance. " +
        "Use BaseAgent to create agent-scoped instances with proper isolation."
      );
    }
    this.network = network;
    this.wallet = wallet;
  }

  /**
   * Get the wallet instance
   */
  private getWallet(): ethers.HDNodeWallet | ethers.Wallet {
    return this.wallet;
  }

  /**
   * Get wallet information for ANP-3x agent description
   */
  async getWalletInfo(): Promise<WalletInfo> {
    const wallet = await this.getWallet();

    return {
      address: wallet.address,
      networks: ["base-sepolia", "base"],
      supportedTokens: ["ETH", "USDC"],
    };
  }

  /**
   * RPC Method: wallet.getAddress
   * Returns the agent's wallet address
   */
  async handleGetAddress(): Promise<{ address: string; network: string }> {
    const wallet = await this.getWallet();

    return {
      address: wallet.address,
      network: this.network,
    };
  }

  /**
   * RPC Method: wallet.signMessage
   * Signs a message with the agent's wallet
   */
  async handleSignMessage(params: SignMessageParams): Promise<{ signature: string }> {
    const { message } = params;

    if (!message) {
      throw new Error("Message is required");
    }

    const wallet = await this.getWallet();
    const signature = await wallet.signMessage(message);

    return { signature };
  }

  /**
   * RPC Method: wallet.sendTransaction
   * Sends a transaction from the agent's wallet
   * 
   * NOTE: This is a simple implementation. In production, you should:
   * - Add gas estimation
   * - Add nonce management
   * - Add network validation
   * - Add transaction confirmation waiting
   */
  async handleSendTransaction(params: SendTransactionParams): Promise<{ txHash: string }> {
    const { to, value, data } = params;

    if (!to || !value) {
      throw new Error("'to' and 'value' are required");
    }

    // Use instance wallet instead of global agentWallet
    const wallet = await this.getWallet();
    
    // Validate address format
    if (!ethers.isAddress(to)) {
      throw new Error("Invalid 'to' address");
    }

    // Production implementation would require:
    // const provider = new ethers.JsonRpcProvider(RPC_URL);
    // const connectedWallet = wallet.connect(provider);
    // const tx = await connectedWallet.sendTransaction({ to, value, data });
    // return { txHash: tx.hash };

    throw new Error(
      "wallet.sendTransaction is not yet implemented. " +
      "Use Web3 native methods or wait for future implementation."
    );
  }

  /**
   * Handle any wallet-related RPC method
   */
  async handleRpcMethod(method: string, params: any): Promise<any> {
    switch (method) {
      case "wallet.getAddress":
        return this.handleGetAddress();
      
      case "wallet.signMessage":
        return this.handleSignMessage(params);
      
      case "wallet.sendTransaction":
        return this.handleSendTransaction(params);
      
      default:
        throw new Error(`Unknown wallet method: ${method}`);
    }
  }
}

// Legacy singleton export removed
// walletExtension singleton has been deprecated
// Use ANP3xAgent to create agent-scoped WalletExtension instances
// See server/agents/anp3x-agent.ts and server/agents/daogent.ts for examples
