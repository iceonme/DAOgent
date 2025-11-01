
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

/**
 * DAOgent 实例管理
 * 每个 DAO 部署实例只有一个 DAOgent,在首次 DAO 初始化时创建
 */
let daogentInstance: DAOgent | null = null;

/**
 * 获取或创建 DAOgent 实例
 * @param daoName - DAO 名称(用于日志),可选
 * @returns DAOgent 实例
 */
export function getDAOgentInstance(daoName?: string): DAOgent {
  if (!daogentInstance) {
    // 从环境变量加载私钥(如果存在)
    const privateKey = process.env.DAOGENT_PRIVATE_KEY;
    daogentInstance = new DAOgent(privateKey);
    
    // Log initialization result
    const initResult = daogentInstance.getInitResult();
    const displayName = daoName || "DAOgent";
    
    if (initResult?.needsSecret) {
      console.warn("⚠️  DAOGENT_PRIVATE_KEY not found in environment");
      console.warn(`⚠️  Generated new ${displayName} Agent wallet`);
      console.warn(`⚠️  Address: ${initResult.address}`);
      console.warn("⚠️  Please add the following to Replit Secrets:");
      console.warn(`⚠️  Key: DAOGENT_PRIVATE_KEY`);
      console.warn(`⚠️  Value: ${initResult.privateKey}`);
    } else {
      console.log(`✅ ${displayName} Agent initialized: ${daogentInstance.getAddress()}`);
    }
  }
  
  return daogentInstance;
}

/**
 * 重置 DAOgent 实例(仅用于测试)
 */
export function resetDAOgentInstance() {
  daogentInstance = null;
}
