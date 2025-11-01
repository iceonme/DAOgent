
import { ANP3xAgent, type AgentConfig } from "./anp3x-agent";

/**
 * DAOgent - DAO Orchestration Agent
 * 
 * Responsibilities:
 * - Coordinate with specialized Agents (Treasury, Safe, Governance)
 * - Handle user chat interactions
 * - Orchestrate DAO operations
 * - Future: Delegate to specialized Agents via ANP RPC
 * 
 * This is a general-purpose DAO management agent class.
 * Specific DAO instances (like MarsDAO) create instances of this class.
 */

export class DAOgent extends ANP3xAgent {
  constructor(privateKey?: string) {
    const config: AgentConfig = {
      agentType: "daogent",
      name: "DAOgent - DAO Orchestration Agent",
      description: "General-purpose DAO orchestration agent. Coordinates treasury management, Safe multisig operations, and governance workflows.",
      privateKey,
      network: "base-sepolia",
    };
    
    super(config);
    
    // Register DAOgent-specific RPC methods
    this.registerDAOgentMethods();
  }

  /**
   * Get DAOgent-specific capabilities
   */
  protected getCapabilities(): string[] {
    return [
      "dao_orchestration",
      "chat_interface",
      "treasury_coordination",
      "safe_coordination",
      "governance_coordination",
      "workflow_management",
    ];
  }

  /**
   * Register DAOgent-specific RPC methods
   */
  private registerDAOgentMethods() {
    // DAO status method
    this.registerMethod("getDAOStatus", async (params: { daoId: string }) => {
      // TODO: Implement actual DAO status retrieval
      return {
        daoId: params.daoId,
        status: "active",
        daogent: this.getAddress(),
      };
    });

    // Future: Add more DAOgent-specific methods
    // - delegateToTreasury
    // - delegateToSafe
    // - delegateToGovernance
  }
}

// Create singleton DAOgent instance for MarsDAO
// Load from environment variable if available
const MARSDAO_AGENT_PRIVATE_KEY = process.env.COORDINATOR_AGENT_PRIVATE_KEY;
export const marsDAOgent = new DAOgent(MARSDAO_AGENT_PRIVATE_KEY);

// Log initialization result
const initResult = marsDAOgent.getInitResult();
if (initResult?.needsSecret) {
  console.warn("⚠️  COORDINATOR_AGENT_PRIVATE_KEY not found in environment");
  console.warn("⚠️  Generated new MarsDAO Agent wallet");
  console.warn(`⚠️  Address: ${initResult.address}`);
  console.warn("⚠️  Please add the following to Replit Secrets:");
  console.warn(`⚠️  Key: COORDINATOR_AGENT_PRIVATE_KEY`);
  console.warn(`⚠️  Value: ${initResult.privateKey}`);
} else {
  console.log(`✅ MarsDAO Agent initialized: ${marsDAOgent.getAddress()}`);
}
