import { type ANPAgentDescription } from "@shared/schema";
import { walletExtension, capabilitiesManager, ANP3X_EXTENSIONS } from "./anp-3x";

// ANP Protocol Integration
// Based on Agent Network Protocol (ANP) for decentralized agent identity and communication
// Extended with ANP-3x for Web3 capabilities
// Note: This file is now DEPRECATED - use ANP3xAgent class instead

export class ANPProtocol {
  private agentDID: string;
  private agentDescription: ANPAgentDescription;
  private walletInfoInitialized = false;

  constructor() {
    // Generate DID-WBA (Decentralized Identifier - Web-Based Authentication)
    // Format: did:wba:<domain>:<path>
    const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || "daogent.replit.app";
    this.agentDID = `did:wba:${domain}:daogent`;

    // Create Agent Description Document (JSON-LD format)
    // Note: walletInfo will be populated lazily when needed
    this.agentDescription = {
      did: this.agentDID,
      name: "DAOgent AI Agent",
      description: "Autonomous AI agent for DAO management with Safe multisig, token deployment, and treasury operations. Supports ANP-3x Web3 extensions.",
      version: "1.0.0",
      capabilities: [
        "wallet_creation",
        "multisig_management",
        "token_deployment",
        "treasury_operations",
        "natural_language_interface",
        "event_notifications",
        // ANP-3x capabilities
        ...capabilitiesManager.getSupportedExtensions(),
      ],
      endpoints: {
        chat: "/api/chat/message",
        rpc: "/rpc",
        agentDescription: "/.well-known/agent-descriptions",
        websocket: "/ws",
      },
      // ANP-3x extensions list
      extensions: capabilitiesManager.getSupportedExtensions(),
    };
  }

  /**
   * Initialize wallet info (called lazily to avoid blocking startup)
   */
  private async ensureWalletInfo() {
    if (!this.walletInfoInitialized) {
      try {
        const walletInfo = await walletExtension.getWalletInfo();
        this.agentDescription.walletInfo = walletInfo;
        this.walletInfoInitialized = true;
      } catch (error) {
        console.error("Failed to initialize wallet info for ANP-3x:", error);
      }
    }
  }

  getDID(): string {
    return this.agentDID;
  }

  async getAgentDescription(): Promise<ANPAgentDescription> {
    await this.ensureWalletInfo();
    return this.agentDescription;
  }

  // Generate Agent Description Document for discovery
  async getAgentDescriptionDocument() {
    await this.ensureWalletInfo();
    
    const doc: any = {
      "@context": [
        "https://www.w3.org/ns/did/v1",
        "https://agent-network-protocol.com/contexts/v1",
        "https://anp-3x.io/contexts/v1" // ANP-3x context
      ],
      "id": this.agentDID,
      "type": "Agent",
      "name": this.agentDescription.name,
      "description": this.agentDescription.description,
      "version": this.agentDescription.version,
      "capabilities": this.agentDescription.capabilities,
      "service": [
        {
          "id": `${this.agentDID}#chat`,
          "type": "ChatService",
          "serviceEndpoint": this.agentDescription.endpoints.chat,
        },
        {
          "id": `${this.agentDID}#rpc`,
          "type": "JsonRpcService",
          "serviceEndpoint": this.agentDescription.endpoints.rpc,
        },
        {
          "id": `${this.agentDID}#websocket`,
          "type": "WebSocketService",
          "serviceEndpoint": this.agentDescription.endpoints.websocket,
        },
      ],
      "created": new Date().toISOString(),
    };

    // Add ANP-3x extensions if available
    if (this.agentDescription.walletInfo) {
      doc.walletInfo = this.agentDescription.walletInfo;
    }
    if (this.agentDescription.extensions) {
      doc.extensions = this.agentDescription.extensions;
    }

    return doc;
  }

  // Handle JSON-RPC requests (for inter-agent communication)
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

    // Route RPC methods to appropriate handlers
    try {
      let result;

      // Standard ANP methods
      switch (method) {
        case "getAgentInfo":
          result = await this.getAgentDescription();
          break;
        
        case "getCapabilities":
          // ANP-3x enhanced capabilities response
          await this.ensureWalletInfo();
          result = await capabilitiesManager.handleGetCapabilities(
            this.agentDescription.walletInfo
          );
          break;
        
        case "ping":
          result = { status: "online", timestamp: new Date().toISOString() };
          break;
        
        // ANP-3x wallet methods
        case "wallet.getAddress":
        case "wallet.signMessage":
        case "wallet.sendTransaction":
          result = await walletExtension.handleRpcMethod(method, params);
          break;
        
        default:
          return {
            jsonrpc: "2.0",
            id,
            error: {
              code: -32601,
              message: `Method not found: ${method}`,
            },
          };
      }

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
}

export const anpProtocol = new ANPProtocol();
