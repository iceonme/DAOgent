import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { agentService } from "./lib/agent-service";
import { agentEvents } from "./lib/agent-events";
import { toolRegistry } from "./lib/tool-registry";
import { marsDAOgent } from "./agents/daogent";
import { insertSignatureRequestSchema } from "@shared/schema";
import { ethers } from "ethers"; // Make sure ethers is imported

// Import agent tools to register them
import "./lib/agent-tools";

// WebSocket client management
const wsClients = new Map<string, Set<WebSocket>>();

// Function to get the DAOgent instance based on daoId from the current request context
// This is a placeholder and would typically involve looking up the daoId from the request
// or a global context. For now, we'll assume a default or dynamically determined instance.
// In a real-world scenario, you'd likely pass the daoId to this function and use it to
// retrieve the correct agent instance.
function getDAOgentInstance(daoId?: string): typeof marsDAOgent {
  // Placeholder: In a real application, you would dynamically select the DAOgent
  // instance based on the daoId. For now, we'll return the default marsDAOgent.
  // This needs to be integrated with how daoId is available in these contexts.
  console.warn("getDAOgentInstance called without a clear mechanism to determine daoId. Using default marsDAOgent.");
  return marsDAOgent;
}


export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket Server Setup (distinct path to avoid Vite HMR conflict)
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    const daoId = new URL(req.url || '', `http://${req.headers.host}`).searchParams.get('daoId') || 'default';

    // Add client to dao-specific set
    if (!wsClients.has(daoId)) {
      wsClients.set(daoId, new Set());
    }
    wsClients.get(daoId)?.add(ws);

    console.log(`WebSocket client connected for DAO: ${daoId}`);

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('WebSocket message received:', message);
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    });

    ws.on('close', () => {
      wsClients.get(daoId)?.delete(ws);
      console.log(`WebSocket client disconnected from DAO: ${daoId}`);
    });
  });

  // Broadcast event to all connected clients for a specific DAO
  const broadcastToDao = (daoId: string, event: any) => {
    const clients = wsClients.get(daoId);
    if (clients) {
      const message = JSON.stringify(event);
      clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }
  };

  // Listen to agent events and broadcast them
  agentEvents.on('tool_executed', (data) => {
    console.log('Tool executed:', data);
  });

  agentEvents.on('transaction_created', (data) => {
    broadcastToDao(data.daoId, {
      type: 'transaction_created',
      data,
      timestamp: new Date().toISOString(),
    });
  });

  agentEvents.on('system_notification', (data) => {
    // Broadcast with the actual event type from the notification
    broadcastToDao(data.daoId, {
      type: data.event.type, // Use the actual event type (workflow_updated, etc.)
      data: data.event,
      timestamp: new Date().toISOString(),
    });
  });

  // ========== DAO Management APIs ==========

  // Create new DAO
  app.post("/api/dao/initialize", async (req, res) => {
    try {
      const { name, id } = req.body;

      if (!name) {
        return res.status(400).json({ error: "DAO name is required" });
      }

      // Check if DAO with this ID already exists
      if (id) {
        const existing = await storage.getDao(id);
        if (existing) {
          console.log(`DAO ${id} already exists, returning existing DAO`);
          return res.json(existing);
        }
      }

      console.log(`Creating new DAO with name: ${name}, id: ${id || 'auto-generated'}`);
      const dao = await storage.createDao({
        name,
        setupStep: 0,
        isInitialized: false,
        network: "base-sepolia",
        agentWalletAddress: undefined,
        safeAddress: undefined,
        safeThreshold: 2,
        safeOwners: undefined,
        tokenAddress: undefined,
        tokenName: undefined,
        tokenSymbol: undefined,
        tokenTotalSupply: undefined,
      }, id);

      console.log(`DAO created successfully with id: ${dao.id}`);
      res.json(dao);
    } catch (error: any) {
      console.error("Error creating DAO:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get DAO details
  app.get("/api/dao/:id", async (req, res) => {
    try {
      const dao = await storage.getDao(req.params.id);

      if (!dao) {
        return res.status(404).json({ error: "DAO not found" });
      }

      res.json(dao);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Complete setup step
  app.post("/api/dao/:id/setup-step", async (req, res) => {
    try {
      const { step, data } = req.body;
      const dao = await storage.getDao(req.params.id);

      if (!dao) {
        return res.status(404).json({ error: "DAO not found" });
      }

      const updates: any = { setupStep: step };

      // Merge step data into DAO
      Object.assign(updates, data);

      // Mark as initialized if all steps complete
      if (step >= 3) {
        updates.isInitialized = true;
      }

      const updated = await storage.updateDao(req.params.id, updates);

      // Create event
      await storage.createEvent({
        daoId: req.params.id,
        type: "workflow_updated",
        title: `Setup Step ${step} Completed`,
        description: `DAO initialization progress: ${step}/3`,
        severity: "info",
        isRead: false,
        data: undefined,
      });

      broadcastToDao(req.params.id, {
        type: 'workflow_updated',
        data: { step, dao: updated },
        timestamp: new Date().toISOString(),
      });

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== Multisig Transaction APIs ==========

  // Create transfer proposal
  app.post("/api/multisig/propose", async (req, res) => {
    try {
      const { daoId, to, amount, token, description, metadata } = req.body;

      const tx = await storage.createMultisigTransaction({
        daoId,
        to,
        value: token === "0x0" ? amount : "0",
        data: undefined,
        description,
        status: "pending",
        signatures: [],
        requiredSignatures: 2,
        expiresAt: new Date(Date.now() + 5 * 60 * 60 * 1000),
        safeTxHash: undefined,
        executedAt: undefined,
        metadata: metadata || undefined,
      });

      await storage.createEvent({
        daoId,
        type: "transaction_created",
        title: "New Transfer Proposal",
        description: `Transfer ${amount} to ${to}`,
        severity: "info",
        isRead: false,
        data: { transactionId: tx.id },
      });

      broadcastToDao(daoId, {
        type: 'transaction_created',
        data: tx,
        timestamp: new Date().toISOString(),
      });

      res.json(tx);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Sign transaction (collect signature)
  app.post("/api/multisig/:id/sign", async (req, res) => {
    try {
      const { signature, signer } = req.body;
      const tx = await storage.getMultisigTransaction(req.params.id);

      if (!tx) {
        return res.status(404).json({ error: "Transaction not found" });
      }

      await storage.addSignature(req.params.id, {
        address: signer,
        signature,
        signedAt: new Date().toISOString(),
      });

      const updated = await storage.getMultisigTransaction(req.params.id);

      broadcastToDao(tx.daoId, {
        type: 'signature_received',
        data: { transactionId: req.params.id, signer },
        timestamp: new Date().toISOString(),
      });

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get transaction details
  app.get("/api/multisig/:txId", async (req, res) => {
    try {
      const tx = await storage.getMultisigTransaction(req.params.txId);

      if (!tx) {
        return res.status(404).json({ error: "Transaction not found" });
      }

      res.json(tx);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get pending transactions
  app.get("/api/multisig/pending/:daoId", async (req, res) => {
    try {
      const transactions = await storage.getPendingTransactions(req.params.daoId);
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== Signature Request APIs ==========

  // Create signature request
  app.post("/api/signature-requests", async (req, res) => {
    try {
      const validatedData = insertSignatureRequestSchema.parse(req.body);
      const signatureRequest = await storage.createSignatureRequest(validatedData);

      res.json(signatureRequest);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get signature request by ID
  app.get("/api/signature-requests/:id", async (req, res) => {
    try {
      const signatureRequest = await storage.getSignatureRequest(req.params.id);

      if (!signatureRequest) {
        return res.status(404).json({ error: "Signature request not found" });
      }

      res.json(signatureRequest);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get signature request by slug (public endpoint for signing page)
  app.get("/api/signature-requests/slug/:slug", async (req, res) => {
    try {
      const signatureRequest = await storage.getSignatureRequestBySlug(req.params.slug);

      if (!signatureRequest) {
        return res.status(404).json({ error: "Signature request not found" });
      }

      res.json(signatureRequest);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get pending signature requests for a DAO
  app.get("/api/signature-requests/pending/:daoId", async (req, res) => {
    try {
      const requests = await storage.getPendingSignatureRequests(req.params.daoId);
      res.json(requests);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin sign request
  app.post("/api/signature-requests/:id/admin-sign", async (req, res) => {
    try {
      const { address, signature } = req.body;
      const requestId = req.params.id;

      if (!address || !signature) {
        return res.status(400).json({ error: "Address and signature are required" });
      }

      // Get signature request
      const signatureRequest = await storage.getSignatureRequest(requestId);
      if (!signatureRequest) {
        return res.status(404).json({ error: "Signature request not found" });
      }

      // Verify this is an admin-type request
      if (signatureRequest.signatureType !== "admin") {
        return res.status(400).json({ error: "This endpoint is only for admin signature requests" });
      }

      // Verify address matches required signer
      if (signatureRequest.requiredSigner?.toLowerCase() !== address.toLowerCase()) {
        return res.status(403).json({ error: "Only the required signer can sign this request" });
      }

      // Check if already signed
      if ((signatureRequest.currentSignatures ?? 0) >= 1) {
        return res.status(400).json({ error: "This request has already been signed" });
      }

      // Update signature request
      const updated = await storage.updateSignatureRequest(requestId, {
        currentSignatures: 1,
        status: "signed" as const,
      });

      // Broadcast update
      if (signatureRequest.daoId) {
        broadcastToDao(signatureRequest.daoId, {
          type: 'signature_collected',
          data: {
            requestId,
            address,
          },
          timestamp: new Date().toISOString(),
        });
      }

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update signature request status
  app.patch("/api/signature-requests/:id", async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    try {
      await storage.updateSignatureRequest(id, updates);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to update signature request:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Notify Agent that signature is complete
  app.post("/api/signature-requests/notify", async (req, res) => {
    const { slug, txHash } = req.body;

    try {
      const signatureRequest = await storage.getSignatureRequestBySlug(slug);
      if (!signatureRequest) {
        return res.status(404).json({ error: "Signature request not found" });
      }

      // Check if this is a fund_agent_wallet request
      if (signatureRequest.title === "Fund Agent Wallet") {
        // Update DAO to step 3 (step 2 completed)
        await storage.updateDao(signatureRequest.daoId, {
          setupStep: 3,
          processingStep: null
        });

        // Notify Agent
        await agentService.notifyAgent(signatureRequest.daoId, {
          type: "signature_completed",
          title: "Agent转账已完成",
          description: `转账交易: ${txHash}`,
          data: { txHash }
        });
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to notify signature completion:", error);
      res.status(500).json({ error: error.message });
    }
  });


  // ========== Agent Chat APIs ==========

  // Send message to agent (streaming)
  app.get("/api/chat/stream", async (req, res) => {
    try {
      const { daoId, message } = req.query;

      if (!daoId || !message) {
        return res.status(400).json({ error: "daoId and message are required" });
      }

      // Set up SSE
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      // Save user message
      await storage.createChatMessage({
        daoId: daoId as string,
        role: "user",
        content: message as string,
        toolCalls: undefined,
        metadata: undefined,
      });

      // Process message with streaming
      await agentService.processMessageStream(daoId as string, message as string, (chunk: string) => {
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      });

      // Send done signal
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();

      // Broadcast completion
      broadcastToDao(daoId as string, {
        type: 'agent_message_complete',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error("Error streaming agent message:", error);
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  });

  // Send message to agent (non-streaming fallback)
  app.post("/api/chat/message", async (req, res) => {
    try {
      const { daoId, message } = req.body;

      if (!daoId || !message) {
        return res.status(400).json({ error: "daoId and message are required" });
      }

      const response = await agentService.processMessage(daoId, message);

      broadcastToDao(daoId, {
        type: 'agent_message',
        data: { content: response },
        timestamp: new Date().toISOString(),
      });

      res.json({ response });
    } catch (error: any) {
      console.error("Error processing agent message:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get chat history
  app.get("/api/chat/history/:daoId", async (req, res) => {
    try {
      const history = await storage.getChatHistory(req.params.daoId);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== Tool Registry APIs ==========

  // Execute tool
  app.post("/api/tools/execute", async (req, res) => {
    try {
      const { toolName, params } = req.body;

      if (!toolName) {
        return res.status(400).json({ error: "toolName is required" });
      }

      const result = await toolRegistry.execute(toolName, params);
      res.json({ result });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // List available tools
  app.get("/api/tools/list", async (req, res) => {
    try {
      const tools = toolRegistry.getDefinitions();
      res.json({ tools });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== Events APIs ==========

  // Get events
  app.get("/api/events/:daoId", async (req, res) => {
    try {
      const events = await storage.getEvents(req.params.daoId);
      res.json(events);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Mark event as read
  app.post("/api/events/:id/read", async (req, res) => {
    try {
      await storage.markEventAsRead(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== ANP Protocol APIs ==========

  // Agent discovery endpoint (ANP protocol)
  app.get("/.well-known/agent-descriptions", (req, res) => {
    // Note: This endpoint might need to be updated to be DAO-specific if agents are per-DAO
    // For now, it points to a default or a mechanism to get the correct agent.
    const agentDescriptionEndpoint = "/ad.json"; // Default endpoint
    res.json({
      agents: [
        {
          did: getDAOgentInstance().getDID(),
          url: agentDescriptionEndpoint,
        },
      ],
    });
  });

  // ANP-3x Agent Description endpoint
  app.get("/anp/description", async (_req, res) => {
    try {
      const daogent = getDAOgentInstance();
      const description = daogent.getAgentDescription();
      res.json(description);
    } catch (error: any) {
      console.error("Error getting agent description:", error);
      res.status(500).json({ error: error.message });
    }
  });


  // ANP-3x RPC endpoint
  app.post("/anp/rpc", async (req, res) => {
    try {
      const { method, params } = req.body;
      const daogent = getDAOgentInstance();
      const result = await daogent.handleRPC(method, params);
      res.json(result);
    } catch (error: any) {
      console.error("Error handling RPC request:", error);
      res.status(500).json({
        jsonrpc: "2.0",
        id: req.body?.id, // Use optional chaining for safety
        error: {
          code: -32603,
          message: error.message || "Internal error",
        },
      });
    }
  });


  // Agent description document (ANP protocol + ANP-3x extensions) - This seems to be a duplicate or older way of serving AD
  app.get("/ad.json", async (req, res) => {
    try {
      // This might need to be DAO-specific if the agent description varies per DAO
      const agentDescription = getDAOgentInstance().getAgentDescriptionDocument();
      res.json(agentDescription);
    } catch (error: any) {
      console.error("Error getting agent description document:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // JSON-RPC endpoint for inter-agent communication (ANP protocol) - This seems to be a duplicate of /anp/rpc
  app.post("/rpc", async (req, res) => {
    try {
      // This might need to be DAO-specific if the RPC handling varies per DAO
      const result = getDAOgentInstance().handleJsonRpc(req.body);
      res.json(result);
    } catch (error: any) {
      console.error("Error handling JSON-RPC:", error);
      res.status(500).json({
        jsonrpc: "2.0",
        id: req.body.id,
        error: {
          code: -32603,
          message: error.message || "Internal error",
        },
      });
    }
  });


  return httpServer;
}