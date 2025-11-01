
import { ethers } from "ethers";
import { type ANPAgentDescription } from "@shared/schema";
import { ANP3X_EXTENSIONS } from "../lib/anp-3x";
import { WalletExtension } from "../lib/anp-3x/wallet-extension";
import { CapabilitiesManager } from "../lib/anp-3x/capabilities";

/**
 * ANP3xAgent - Foundation class for all ANP-3x compliant Agents
 * 
 * Design Philosophy:
 * - Implements ANP 1.0 Core + ANP-3x Web3 Extensions
 * - Each Agent has independent wallet and DID
 * - Stateless operation (can be extracted as independent service)
 * - Standard ANP-3x RPC interface
 * - Designed for future npm package extraction
 * 
 * Architecture:
 * - Each Agent instance has its own WalletExtension and CapabilitiesManager
 * - This ensures proper ANP-3x protocol compliance
 * - No shared state between Agents
 */

export interface AgentConfig {
  agentType: string;          // e.g., "daogent", "treasury", "safe"
  name: string;
  description: string;
  privateKey?: string;        // Optional: load existing wallet
  network?: string;           // Default: "base-sepolia"
}

export interface WalletInfo {
  address: string;
  networks: string[];
  supportedTokens: string[];
  publicKey?: string;
}

export interface AgentInitResult {
  address: string;
  privateKey?: string;        // Only returned if new wallet was generated
  needsSecret: boolean;
}

export abstract class ANP3xAgent {
  protected wallet: ethers.HDNodeWallet | ethers.Wallet;
  protected did: string;
  protected agentType: string;
  protected network: string;
  protected agentDescription: ANPAgentDescription;
  protected rpcMethods: Map<string, (params: any) => Promise<any>>;
  
  // Each Agent has its own ANP-3x extension instances
  protected walletExtension: WalletExtension;
  protected capabilitiesManager: CapabilitiesManager;
  
  private initResult: AgentInitResult | null = null;

  constructor(config: AgentConfig) {
    this.agentType = config.agentType;
    this.network = config.network || "base-sepolia";
    
    // Initialize wallet
    if (config.privateKey) {
      this.wallet = new ethers.Wallet(config.privateKey);
      this.initResult = {
        address: this.wallet.address,
        needsSecret: false,
      };
    } else {
      this.wallet = ethers.Wallet.createRandom();
      this.initResult = {
        address: this.wallet.address,
        privateKey: this.wallet.privateKey,
        needsSecret: true,
      };
    }

    // Generate DID (Decentralized Identifier)
    const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || "marsdao.base";
    this.did = `did:wba:${domain}:${config.agentType}`;

    // Create Agent-specific ANP-3x extension instances
    this.walletExtension = new WalletExtension(this.network, this.wallet);
    this.capabilitiesManager = new CapabilitiesManager();

    // Initialize RPC method registry
    this.rpcMethods = new Map();
    
    // Register standard ANP methods
    this.registerStandardMethods();
    
    // Register ANP-3x wallet methods
    this.registerWalletMethods();

    // Create Agent Description Document
    this.agentDescription = {
      did: this.did,
      name: config.name,
      description: config.description,
      version: "1.0.0",
      capabilities: [
        ...this.getCapabilities(),
        ...this.capabilitiesManager.getSupportedExtensions(),
      ],
      endpoints: {
        chat: `/api/chat/message`,
        rpc: `/rpc`,
        agentDescription: `/ad.json`,
        websocket: `/ws`,
      },
      extensions: this.capabilitiesManager.getSupportedExtensions(),
      walletInfo: {
        address: this.wallet.address,
        networks: [this.network, "base"],
        supportedTokens: ["ETH", "USDC"],
      },
    };
  }

  /**
   * Get Agent-specific capabilities (to be overridden by subclasses)
   */
  protected abstract getCapabilities(): string[];

  /**
   * Register standard ANP methods
   */
  private registerStandardMethods() {
    this.rpcMethods.set("getAgentInfo", async () => this.agentDescription);
    this.rpcMethods.set("getCapabilities", async () => 
      this.capabilitiesManager.handleGetCapabilities(this.agentDescription.walletInfo)
    );
    this.rpcMethods.set("ping", async () => ({
      status: "online",
      timestamp: new Date().toISOString(),
      agent: this.agentType,
    }));
  }

  /**
   * Register ANP-3x wallet methods
   */
  private registerWalletMethods() {
    this.rpcMethods.set("wallet.getAddress", async () => 
      this.walletExtension.handleGetAddress()
    );

    this.rpcMethods.set("wallet.signMessage", async (params: any) => 
      this.walletExtension.handleSignMessage(params)
    );

    this.rpcMethods.set("wallet.sendTransaction", async (params: any) => 
      this.walletExtension.handleSendTransaction(params)
    );
  }

  /**
   * Register a custom RPC method (PUBLIC API for subclasses)
   */
  public registerMethod(method: string, handler: (params: any) => Promise<any>) {
    this.rpcMethods.set(method, handler);
  }
  
  /**
   * Register a capability extension (PUBLIC API for subclasses)
   */
  public registerExtension(extensionId: string) {
    this.capabilitiesManager.registerExtension(extensionId);
    // Update agent description
    this.agentDescription.extensions = this.capabilitiesManager.getSupportedExtensions();
    this.agentDescription.capabilities = [
      ...this.getCapabilities(),
      ...this.capabilitiesManager.getSupportedExtensions(),
    ];
  }

  /**
   * Get initialization result (includes private key if newly generated)
   * This is the ONLY way to access the private key after creation
   */
  public getInitResult(): AgentInitResult | null {
    return this.initResult;
  }

  /**
   * Handle JSON-RPC requests
   */
  async handleJsonRpc(request: any): Promise<any> {
    const { jsonrpc, id, method, params } = request;

    if (jsonrpc !== "2.0") {
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32600,
          message: "Invalid Request",
        },
      };
    }

    try {
      const handler = this.rpcMethods.get(method);
      
      if (!handler) {
        return {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32601,
            message: `Method not found: ${method}`,
          },
        };
      }

      const result = await handler(params);

      return {
        jsonrpc: "2.0",
        id,
        result,
      };
    } catch (error: any) {
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32603,
          message: error.message || "Internal error",
        },
      };
    }
  }

  /**
   * Get Agent Description Document (for discovery)
   */
  async getAgentDescriptionDocument() {
    return {
      "@context": [
        "https://www.w3.org/ns/did/v1",
        "https://agent-network-protocol.com/contexts/v1",
        "https://anp-3x.io/contexts/v1",
      ],
      "id": this.did,
      "type": "Agent",
      "agentType": this.agentType,
      "name": this.agentDescription.name,
      "description": this.agentDescription.description,
      "version": this.agentDescription.version,
      "capabilities": this.agentDescription.capabilities,
      "service": [
        {
          "id": `${this.did}#chat`,
          "type": "ChatService",
          "serviceEndpoint": this.agentDescription.endpoints.chat,
        },
        {
          "id": `${this.did}#rpc`,
          "type": "JsonRpcService",
          "serviceEndpoint": this.agentDescription.endpoints.rpc,
        },
        {
          "id": `${this.did}#websocket`,
          "type": "WebSocketService",
          "serviceEndpoint": this.agentDescription.endpoints.websocket,
        },
      ],
      "walletInfo": this.agentDescription.walletInfo,
      "extensions": this.agentDescription.extensions,
      "created": new Date().toISOString(),
    };
  }

  // Getters
  getDID(): string {
    return this.did;
  }

  getWallet(): ethers.HDNodeWallet | ethers.Wallet {
    return this.wallet;
  }

  getAddress(): string {
    return this.wallet.address;
  }

  getAgentType(): string {
    return this.agentType;
  }

  async getAgentDescription(): Promise<ANPAgentDescription> {
    return this.agentDescription;
  }

  /**
   * Sign a message with Agent's wallet
   */
  async signMessage(message: string): Promise<string> {
    return this.wallet.signMessage(message);
  }

  /**
   * Sign a transaction with Agent's wallet
   */
  async signTransaction(transaction: ethers.TransactionRequest): Promise<string> {
    return this.wallet.signTransaction(transaction);
  }
}
