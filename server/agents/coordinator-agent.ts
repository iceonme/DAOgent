import { BaseAgent, type AgentConfig } from "./base-agent";

/**
 * CoordinatorAgent - Main orchestration Agent for MarsDAO
 * 
 * Responsibilities:
 * - Coordinate with specialized Agents (Treasury, Safe, Governance)
 * - Handle user chat interactions
 * - Orchestrate DAO operations
 * - Future: Delegate to specialized Agents via ANP RPC
 */

export class CoordinatorAgent extends BaseAgent {
  constructor(privateKey?: string) {
    const config: AgentConfig = {
      agentType: "coordinator",
      name: "MarsDAO Coordinator Agent",
      description: "Main orchestration agent for MarsDAO. Coordinates treasury management, Safe multisig operations, and governance workflows.",
      privateKey,
      network: "base-sepolia",
    };
    
    super(config);
    
    // Register Coordinator-specific RPC methods
    this.registerCoordinatorMethods();
  }

  /**
   * Get Coordinator-specific capabilities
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
   * Register Coordinator-specific RPC methods
   */
  private registerCoordinatorMethods() {
    // DAO status method
    this.registerMethod("getDAOStatus", async (params: { daoId: string }) => {
      // TODO: Implement actual DAO status retrieval
      return {
        daoId: params.daoId,
        status: "active",
        coordinator: this.getAddress(),
      };
    });

    // Future: Add more coordinator-specific methods
    // - delegateToTreasury
    // - delegateToSafe
    // - delegateToGovernance
  }
}

// Create singleton Coordinator Agent instance for MarsDAO
// Load from environment variable if available
const COORDINATOR_PRIVATE_KEY = process.env.COORDINATOR_AGENT_PRIVATE_KEY;
export const coordinatorAgent = new CoordinatorAgent(COORDINATOR_PRIVATE_KEY);

// Log initialization result
const initResult = coordinatorAgent.getInitResult();
if (initResult?.needsSecret) {
  console.warn("⚠️  COORDINATOR_AGENT_PRIVATE_KEY not found in environment");
  console.warn("⚠️  Generated new Coordinator Agent wallet");
  console.warn(`⚠️  Address: ${initResult.address}`);
  console.warn("⚠️  Please add the following to Replit Secrets:");
  console.warn(`⚠️  Key: COORDINATOR_AGENT_PRIVATE_KEY`);
  console.warn(`⚠️  Value: ${initResult.privateKey}`);
} else {
  console.log(`✅ Coordinator Agent initialized: ${coordinatorAgent.getAddress()}`);
}
