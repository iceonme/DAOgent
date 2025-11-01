import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// DAO Configuration
// Note: agentPrivateKey removed - Agent uses global wallet from AGENT_MASTER_PRIVATE_KEY env var
export const daos = pgTable("daos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  agentWalletAddress: text("agent_wallet_address"),
  safeAddress: text("safe_address"),
  safeThreshold: integer("safe_threshold").default(2),
  safeOwners: jsonb("safe_owners").$type<string[]>(),
  tokenAddress: text("token_address"),
  tokenName: text("token_name"),
  tokenSymbol: text("token_symbol"),
  tokenTotalSupply: text("token_total_supply"),
  network: text("network").default("sepolia"),
  setupStep: integer("setup_step").default(0),
  processingStep: integer("processing_step"), // Step being processed (tool executing, agent responding)
  isInitialized: boolean("is_initialized").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertDaoSchema = createInsertSchema(daos).omit({
  id: true,
  createdAt: true,
});

export type InsertDao = z.infer<typeof insertDaoSchema>;
export type Dao = typeof daos.$inferSelect;

// Multisig Transactions
export const multisigTransactions = pgTable("multisig_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  daoId: varchar("dao_id").notNull(),
  safeTxHash: text("safe_tx_hash"),
  to: text("to").notNull(),
  value: text("value").notNull(),
  data: text("data"),
  description: text("description"),
  status: text("status").notNull().default("pending"),
  signatures: jsonb("signatures").$type<{address: string, signature: string, signedAt: string}[]>().default([]),
  requiredSignatures: integer("required_signatures").notNull(),
  expiresAt: timestamp("expires_at"),
  executedAt: timestamp("executed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  metadata: jsonb("metadata"), // Added metadata field
});

export const insertMultisigTransactionSchema = createInsertSchema(multisigTransactions).omit({
  id: true,
  createdAt: true,
});

export type InsertMultisigTransaction = z.infer<typeof insertMultisigTransactionSchema>;
export type MultisigTransaction = typeof multisigTransactions.$inferSelect;

// Signature Requests (supports both admin authorization and multisig proposals)
export const signatureRequests = pgTable("signature_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: varchar("slug").notNull().unique(), // Short identifier for URL (e.g., "abc123")
  daoId: varchar("dao_id").notNull(),
  signatureType: text("signature_type").notNull(), // "admin" | "multisig"
  title: text("title").notNull(),
  description: text("description"),
  targetUrl: text("target_url").notNull(), // Full signature link
  qrCodeDataUrl: text("qr_code_data_url"), // QR code as data URL
  relatedId: text("related_id"), // multisigTxId or other related entity ID
  requiredSigner: text("required_signer"), // For admin type: the authorized signer address
  requiredSignatures: integer("required_signatures"), // For multisig type: threshold
  currentSignatures: integer("current_signatures").default(0),
  status: text("status").notNull().default("pending"), // "pending" | "signed" | "expired"
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSignatureRequestSchema = createInsertSchema(signatureRequests).omit({
  id: true,
  createdAt: true,
});

export type InsertSignatureRequest = z.infer<typeof insertSignatureRequestSchema>;
export type SignatureRequest = typeof signatureRequests.$inferSelect;

// Agent Events
export const agentEvents = pgTable("agent_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  daoId: varchar("dao_id").notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  data: jsonb("data"),
  severity: text("severity").default("info"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAgentEventSchema = createInsertSchema(agentEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertAgentEvent = z.infer<typeof insertAgentEventSchema>;
export type AgentEvent = typeof agentEvents.$inferSelect;

// Chat Messages
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  daoId: varchar("dao_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  toolCalls: jsonb("tool_calls"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

// Tool Definitions (for Agent)
export const toolDefinitionSchema = z.object({
  name: z.string(),
  description: z.string(),
  parameters: z.record(z.any()),
  category: z.enum(["wallet", "multisig", "token", "transfer", "query", "utility"]),
});

export type ToolDefinition = z.infer<typeof toolDefinitionSchema>;

// ANP Agent Description
export const anpAgentDescriptionSchema = z.object({
  did: z.string().describe("Decentralized Identifier (DID) of the agent"),
  name: z.string().describe("Name of the agent"),
  description: z.string().describe("Description of the agent"),
  version: z.string().describe("Version of the agent"),
  capabilities: z.array(z.string()).describe("List of capabilities the agent provides"),
  endpoints: z.record(z.string()).describe("API endpoints provided by the agent"),
  publicKey: z.string().optional().describe("Public key of the agent for verification"),
  // ANP-3x Web3 Extensions
  walletInfo: z.object({
    address: z.string().describe("Wallet address managed by the agent"),
    networks: z.array(z.string()).describe("Supported blockchain networks"),
    supportedTokens: z.array(z.string()).describe("Supported token symbols or addresses"),
  }).optional(),
  extensions: z.array(z.string()).optional(), // ANP-3x extension identifiers
});

export type ANPAgentDescription = z.infer<typeof anpAgentDescriptionSchema>;

// Workflow State
export const workflowSchema = z.object({
  id: z.string(),
  type: z.enum(["dao_init", "multisig_transfer", "token_deploy", "signature_collection"]),
  status: z.enum(["pending", "in_progress", "completed", "failed"]),
  currentStep: z.number(),
  totalSteps: z.number(),
  data: z.record(z.any()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Workflow = z.infer<typeof workflowSchema>;

// Treasury Asset
export const treasuryAssetSchema = z.object({
  address: z.string(),
  symbol: z.string(),
  name: z.string(),
  balance: z.string(),
  decimals: z.number(),
  valueUSD: z.number().optional(),
});

export type TreasuryAsset = z.infer<typeof treasuryAssetSchema>;

// WebSocket Event Types
export const wsEventSchema = z.object({
  type: z.enum([
    "agent_message",
    "system_event",
    "signature_received",
    "transaction_confirmed",
    "workflow_updated",
    "treasury_updated",
  ]),
  data: z.record(z.any()),
  timestamp: z.string(),
});

export type WSEvent = z.infer<typeof wsEventSchema>;