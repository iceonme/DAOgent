import { 
  type Dao, 
  type InsertDao,
  type MultisigTransaction,
  type InsertMultisigTransaction,
  type SignatureRequest,
  type InsertSignatureRequest,
  type AgentEvent,
  type InsertAgentEvent,
  type ChatMessage,
  type InsertChatMessage,
  type Workflow,
  type TreasuryAsset,
  daos,
  multisigTransactions,
  signatureRequests,
  agentEvents,
  chatMessages,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // DAO Operations
  createDao(dao: InsertDao, customId?: string): Promise<Dao>;
  getDao(id: string): Promise<Dao | undefined>;
  updateDao(id: string, updates: Partial<Dao>): Promise<Dao | undefined>;
  
  // Multisig Transaction Operations
  createMultisigTransaction(tx: InsertMultisigTransaction): Promise<MultisigTransaction>;
  getMultisigTransaction(id: string): Promise<MultisigTransaction | undefined>;
  getPendingTransactions(daoId: string): Promise<MultisigTransaction[]>;
  updateMultisigTransaction(id: string, updates: Partial<MultisigTransaction>): Promise<MultisigTransaction | undefined>;
  addSignature(txId: string, signature: { address: string; signature: string; signedAt: string }): Promise<MultisigTransaction | undefined>;
  
  // Signature Request Operations
  createSignatureRequest(req: InsertSignatureRequest): Promise<SignatureRequest>;
  getSignatureRequest(id: string): Promise<SignatureRequest | undefined>;
  getSignatureRequestBySlug(slug: string): Promise<SignatureRequest | undefined>;
  updateSignatureRequest(id: string, updates: Partial<SignatureRequest>): Promise<SignatureRequest | undefined>;
  getPendingSignatureRequests(daoId: string): Promise<SignatureRequest[]>;
  
  // Agent Event Operations
  createEvent(event: InsertAgentEvent): Promise<AgentEvent>;
  getEvents(daoId: string): Promise<AgentEvent[]>;
  markEventAsRead(id: string): Promise<void>;
  
  // Chat Message Operations
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatHistory(daoId: string): Promise<ChatMessage[]>;
  
  // Workflow Operations
  createWorkflow(workflow: Workflow): Promise<Workflow>;
  getWorkflow(id: string): Promise<Workflow | undefined>;
  updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow | undefined>;
  
  // Treasury Operations (in-memory cache)
  cacheTreasuryAssets(safeAddress: string, assets: TreasuryAsset[]): Promise<void>;
  getCachedTreasuryAssets(safeAddress: string): Promise<TreasuryAsset[] | undefined>;
}

export class MemStorage implements IStorage {
  private daos: Map<string, Dao>;
  private multisigTransactions: Map<string, MultisigTransaction>;
  private signatureRequests: Map<string, SignatureRequest>;
  private events: Map<string, AgentEvent>;
  private chatMessages: Map<string, ChatMessage>;
  private workflows: Map<string, Workflow>;
  private treasuryCache: Map<string, TreasuryAsset[]>;

  constructor() {
    this.daos = new Map();
    this.multisigTransactions = new Map();
    this.signatureRequests = new Map();
    this.events = new Map();
    this.chatMessages = new Map();
    this.workflows = new Map();
    this.treasuryCache = new Map();
  }

  // DAO Operations
  async createDao(insertDao: InsertDao, customId?: string): Promise<Dao> {
    const id = customId || randomUUID();
    const dao: Dao = {
      ...insertDao,
      id,
      createdAt: new Date(),
    };
    this.daos.set(id, dao);
    return dao;
  }

  async getDao(id: string): Promise<Dao | undefined> {
    return this.daos.get(id);
  }

  async updateDao(id: string, updates: Partial<Dao>): Promise<Dao | undefined> {
    const dao = this.daos.get(id);
    if (!dao) return undefined;
    
    const updated = { ...dao, ...updates };
    this.daos.set(id, updated);
    return updated;
  }

  // Multisig Transaction Operations
  async createMultisigTransaction(insertTx: InsertMultisigTransaction): Promise<MultisigTransaction> {
    const id = randomUUID();
    const tx: MultisigTransaction = {
      ...insertTx,
      id,
      createdAt: new Date(),
    };
    this.multisigTransactions.set(id, tx);
    return tx;
  }

  async getMultisigTransaction(id: string): Promise<MultisigTransaction | undefined> {
    return this.multisigTransactions.get(id);
  }

  async getPendingTransactions(daoId: string): Promise<MultisigTransaction[]> {
    return Array.from(this.multisigTransactions.values())
      .filter(tx => tx.daoId === daoId && tx.status === "pending")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updateMultisigTransaction(id: string, updates: Partial<MultisigTransaction>): Promise<MultisigTransaction | undefined> {
    const tx = this.multisigTransactions.get(id);
    if (!tx) return undefined;
    
    const updated = { ...tx, ...updates };
    this.multisigTransactions.set(id, updated);
    return updated;
  }

  async addSignature(txId: string, signature: { address: string; signature: string; signedAt: string }): Promise<MultisigTransaction | undefined> {
    const tx = this.multisigTransactions.get(txId);
    if (!tx) return undefined;
    
    const signatures = tx.signatures || [];
    const updated = {
      ...tx,
      signatures: [...signatures, signature],
    };
    this.multisigTransactions.set(txId, updated);
    return updated;
  }

  // Signature Request Operations
  async createSignatureRequest(insertReq: InsertSignatureRequest): Promise<SignatureRequest> {
    const id = randomUUID();
    const req: SignatureRequest = {
      ...insertReq,
      id,
      createdAt: new Date(),
    };
    this.signatureRequests.set(id, req);
    return req;
  }

  async getSignatureRequest(id: string): Promise<SignatureRequest | undefined> {
    return this.signatureRequests.get(id);
  }

  async getSignatureRequestBySlug(slug: string): Promise<SignatureRequest | undefined> {
    return Array.from(this.signatureRequests.values())
      .find(req => req.slug === slug);
  }

  async updateSignatureRequest(id: string, updates: Partial<SignatureRequest>): Promise<SignatureRequest | undefined> {
    const req = this.signatureRequests.get(id);
    if (!req) return undefined;
    
    const updated = { ...req, ...updates };
    this.signatureRequests.set(id, updated);
    return updated;
  }

  async getPendingSignatureRequests(daoId: string): Promise<SignatureRequest[]> {
    return Array.from(this.signatureRequests.values())
      .filter(req => req.daoId === daoId && req.status === "pending")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Agent Event Operations
  async createEvent(insertEvent: InsertAgentEvent): Promise<AgentEvent> {
    const id = randomUUID();
    const event: AgentEvent = {
      ...insertEvent,
      id,
      createdAt: new Date(),
    };
    this.events.set(id, event);
    return event;
  }

  async getEvents(daoId: string): Promise<AgentEvent[]> {
    return Array.from(this.events.values())
      .filter(event => event.daoId === daoId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async markEventAsRead(id: string): Promise<void> {
    const event = this.events.get(id);
    if (event) {
      this.events.set(id, { ...event, isRead: true });
    }
  }

  // Chat Message Operations
  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...insertMessage,
      id,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getChatHistory(daoId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(msg => msg.daoId === daoId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  // Workflow Operations
  async createWorkflow(workflow: Workflow): Promise<Workflow> {
    this.workflows.set(workflow.id, workflow);
    return workflow;
  }

  async getWorkflow(id: string): Promise<Workflow | undefined> {
    return this.workflows.get(id);
  }

  async updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow | undefined> {
    const workflow = this.workflows.get(id);
    if (!workflow) return undefined;
    
    const updated = { 
      ...workflow, 
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.workflows.set(id, updated);
    return updated;
  }

  // Treasury Operations
  async cacheTreasuryAssets(safeAddress: string, assets: TreasuryAsset[]): Promise<void> {
    this.treasuryCache.set(safeAddress, assets);
  }

  async getCachedTreasuryAssets(safeAddress: string): Promise<TreasuryAsset[] | undefined> {
    return this.treasuryCache.get(safeAddress);
  }
}

// Drizzle Database Storage Implementation
export class DrizzleStorage implements IStorage {
  private db;
  private treasuryCache: Map<string, TreasuryAsset[]>;

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        'DATABASE_URL environment variable is required for database persistence. ' +
        'Please ensure the PostgreSQL database is created and DATABASE_URL is set.'
      );
    }
    const sql = neon(process.env.DATABASE_URL);
    this.db = drizzle(sql);
    this.treasuryCache = new Map();
  }

  // DAO Operations
  async createDao(insertDao: InsertDao, customId?: string): Promise<Dao> {
    const id = customId || randomUUID();
    const [dao] = await this.db.insert(daos).values({
      ...insertDao,
      id,
    }).returning();
    return dao;
  }

  async getDao(id: string): Promise<Dao | undefined> {
    const [dao] = await this.db.select().from(daos).where(eq(daos.id, id));
    return dao;
  }

  async updateDao(id: string, updates: Partial<Dao>): Promise<Dao | undefined> {
    // Remove undefined values to satisfy Drizzle schema constraints
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );
    const [updated] = await this.db.update(daos)
      .set(cleanUpdates)
      .where(eq(daos.id, id))
      .returning();
    return updated;
  }

  // Multisig Transaction Operations
  async createMultisigTransaction(insertTx: InsertMultisigTransaction): Promise<MultisigTransaction> {
    const [tx] = await this.db.insert(multisigTransactions).values(insertTx).returning();
    return tx;
  }

  async getMultisigTransaction(id: string): Promise<MultisigTransaction | undefined> {
    const [tx] = await this.db.select().from(multisigTransactions).where(eq(multisigTransactions.id, id));
    return tx;
  }

  async getPendingTransactions(daoId: string): Promise<MultisigTransaction[]> {
    return await this.db.select()
      .from(multisigTransactions)
      .where(and(
        eq(multisigTransactions.daoId, daoId),
        eq(multisigTransactions.status, "pending")
      ))
      .orderBy(desc(multisigTransactions.createdAt));
  }

  async updateMultisigTransaction(id: string, updates: Partial<MultisigTransaction>): Promise<MultisigTransaction | undefined> {
    // Remove undefined values to satisfy Drizzle schema constraints
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );
    const [updated] = await this.db.update(multisigTransactions)
      .set(cleanUpdates)
      .where(eq(multisigTransactions.id, id))
      .returning();
    return updated;
  }

  async addSignature(txId: string, signature: { address: string; signature: string; signedAt: string }): Promise<MultisigTransaction | undefined> {
    const [tx] = await this.db.select().from(multisigTransactions).where(eq(multisigTransactions.id, txId));
    if (!tx) return undefined;

    const signatures = [...(tx.signatures || []), signature];
    const [updated] = await this.db.update(multisigTransactions)
      .set({ signatures })
      .where(eq(multisigTransactions.id, txId))
      .returning();
    return updated;
  }

  // Signature Request Operations
  async createSignatureRequest(req: InsertSignatureRequest): Promise<SignatureRequest> {
    const [request] = await this.db.insert(signatureRequests).values(req).returning();
    return request;
  }

  async getSignatureRequest(id: string): Promise<SignatureRequest | undefined> {
    const [request] = await this.db.select().from(signatureRequests).where(eq(signatureRequests.id, id));
    return request;
  }

  async getSignatureRequestBySlug(slug: string): Promise<SignatureRequest | undefined> {
    const [request] = await this.db.select().from(signatureRequests).where(eq(signatureRequests.slug, slug));
    return request;
  }

  async updateSignatureRequest(id: string, updates: Partial<SignatureRequest>): Promise<SignatureRequest | undefined> {
    // Remove undefined values to satisfy Drizzle schema constraints
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );
    const [updated] = await this.db.update(signatureRequests)
      .set(cleanUpdates)
      .where(eq(signatureRequests.id, id))
      .returning();
    return updated;
  }

  async getPendingSignatureRequests(daoId: string): Promise<SignatureRequest[]> {
    return await this.db.select()
      .from(signatureRequests)
      .where(and(
        eq(signatureRequests.daoId, daoId),
        eq(signatureRequests.status, "pending")
      ))
      .orderBy(desc(signatureRequests.createdAt));
  }

  // Agent Event Operations
  async createEvent(event: InsertAgentEvent): Promise<AgentEvent> {
    const [created] = await this.db.insert(agentEvents).values(event).returning();
    return created;
  }

  async getEvents(daoId: string): Promise<AgentEvent[]> {
    return await this.db.select()
      .from(agentEvents)
      .where(eq(agentEvents.daoId, daoId))
      .orderBy(desc(agentEvents.createdAt));
  }

  async markEventAsRead(id: string): Promise<void> {
    await this.db.update(agentEvents)
      .set({ isRead: true })
      .where(eq(agentEvents.id, id));
  }

  // Chat Message Operations
  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await this.db.insert(chatMessages).values(message).returning();
    return created;
  }

  async getChatHistory(daoId: string): Promise<ChatMessage[]> {
    return await this.db.select()
      .from(chatMessages)
      .where(eq(chatMessages.daoId, daoId))
      .orderBy(chatMessages.createdAt);
  }

  // Workflow Operations (kept in-memory for now as they're ephemeral)
  private workflows: Map<string, Workflow> = new Map();

  async createWorkflow(workflow: Workflow): Promise<Workflow> {
    this.workflows.set(workflow.id, workflow);
    return workflow;
  }

  async getWorkflow(id: string): Promise<Workflow | undefined> {
    return this.workflows.get(id);
  }

  async updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow | undefined> {
    const workflow = this.workflows.get(id);
    if (!workflow) return undefined;
    
    const updated = { 
      ...workflow, 
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.workflows.set(id, updated);
    return updated;
  }

  // Treasury Operations (kept in-memory as a cache)
  async cacheTreasuryAssets(safeAddress: string, assets: TreasuryAsset[]): Promise<void> {
    this.treasuryCache.set(safeAddress, assets);
  }

  async getCachedTreasuryAssets(safeAddress: string): Promise<TreasuryAsset[] | undefined> {
    return this.treasuryCache.get(safeAddress);
  }
}

// Initialize storage based on DATABASE_URL availability
function initializeStorage(): IStorage {
  if (process.env.DATABASE_URL) {
    console.log('📦 Using PostgreSQL database for persistence');
    return new DrizzleStorage();
  } else {
    console.warn('⚠️  DATABASE_URL not found, falling back to in-memory storage');
    console.warn('⚠️  Data will be lost on server restart');
    return new MemStorage();
  }
}

export const storage = initializeStorage();
