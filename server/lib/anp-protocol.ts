import { type ANPAgentDescription } from "@shared/schema";

// ANP Protocol Integration
// Based on Agent Network Protocol (ANP) for decentralized agent identity and communication

export class ANPProtocol {
  private agentDID: string;
  private agentDescription: ANPAgentDescription;

  constructor() {
    // Generate DID-WBA (Decentralized Identifier - Web-Based Authentication)
    // Format: did:wba:<domain>:<path>
    const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || "daogent.replit.app";
    this.agentDID = `did:wba:${domain}:agent`;

    // Create Agent Description Document (JSON-LD format)
    this.agentDescription = {
      did: this.agentDID,
      name: "DAOgent AI Agent",
      description: "Autonomous AI agent for DAO management with Safe multisig, token deployment, and treasury operations",
      version: "1.0.0",
      capabilities: [
        "wallet_creation",
        "multisig_management",
        "token_deployment",
        "treasury_operations",
        "natural_language_interface",
        "event_notifications",
        "x402_micropayments",
      ],
      endpoints: {
        chat: "/api/chat/message",
        rpc: "/rpc",
        agentDescription: "/.well-known/agent-descriptions",
        websocket: "/ws",
      },
    };
  }

  getDID(): string {
    return this.agentDID;
  }

  getAgentDescription(): ANPAgentDescription {
    return this.agentDescription;
  }

  // Generate Agent Description Document for discovery
  getAgentDescriptionDocument() {
    return {
      "@context": [
        "https://www.w3.org/ns/did/v1",
        "https://agent-network-protocol.com/contexts/v1"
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

      switch (method) {
        case "getAgentInfo":
          result = this.getAgentDescription();
          break;
        
        case "getCapabilities":
          result = { capabilities: this.agentDescription.capabilities };
          break;
        
        case "ping":
          result = { status: "online", timestamp: new Date().toISOString() };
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
