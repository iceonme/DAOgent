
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
 * @param daoName - DAO 名称(用于显示),可选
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
    
    console.log("\n" + "=".repeat(70));
    console.log(`🚀 ${displayName} 管理平台初始化中...`);
    console.log("=".repeat(70));
    
    if (initResult?.needsSecret) {
      console.warn("\n⚠️  首次部署检测到:");
      console.warn(`⚠️  未找到 DAOGENT_PRIVATE_KEY 环境变量`);
      console.warn(`⚠️  已为 ${displayName} 生成新的 Agent 钱包`);
      console.warn(`⚠️  钱包地址: ${initResult.address}\n`);
      console.warn("📋 请按以下步骤保存钱包私钥:");
      console.warn("   1. 打开 Replit 左侧工具栏 'Secrets' 面板");
      console.warn("   2. 添加新的 Secret:");
      console.warn(`      Key:   DAOGENT_PRIVATE_KEY`);
      console.warn(`      Value: ${initResult.privateKey}`);
      console.warn("   3. 重启服务以使用保存的私钥\n");
      console.warn("⚠️  警告: 私钥只显示一次,请务必保存!");
    } else {
      console.log(`\n✅ ${displayName} Agent 已就绪`);
      console.log(`   钱包地址: ${daogentInstance.getAddress()}`);
    }
    
    console.log("=".repeat(70) + "\n");
  }
  
  return daogentInstance;
}

/**
 * 重置 DAOgent 实例(仅用于测试)
 */
export function resetDAOgentInstance() {
  daogentInstance = null;
}

/**
 * 导出 DAOgent 实例供系统使用
 * 这个实例代表当前部署的 DAO 的专属 Agent
 */
export const daogent = getDAOgentInstance();
