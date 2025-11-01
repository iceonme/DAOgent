
# DAOgent 多Agent架构设计文档

> 版本: 1.0  
> 日期: 2025-01-31  
> 状态: 设计阶段

---

## 1. 概述

本文档描述了基于 **ANP (Agent Network Protocol)** 的分布式多Agent架构设计，用于解耦现有单体Agent系统，实现模块化、可扩展的DAO管理平台。

### 核心目标
- ✅ **独立性**: 每个Agent独立部署、独立访问
- ✅ **标准化**: 遵循ANP协议（DID-WBA + JSON-RPC）
- ✅ **可组合**: Agent之间可跨网络互相调用
- ✅ **链上数据**: 关键数据记录在区块链上

---

## 2. 架构设计

### 2.1 Agent角色划分

```
┌─────────────────────────────────────────────────────────┐
│                    用户界面层                            │
│  (Web UI / Telegram / API)                              │
└────────────────────────┬────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
│ DAO管理Agent │ │ 财务Agent    │ │ 治理Agent    │
│ (DAO Agent)  │ │ (Treasury)   │ │ (Governance) │
└──────┬───────┘ └──────┬───────┘ └──────┬───────┘
       │                │                │
       └────────────────┼────────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
┌───────▼──────┐ ┌─────▼──────┐ ┌─────▼──────┐
│ 多签服务Agent │ │Safe管理Agent│ │查询Agent   │
│ (MultiSig)   │ │(Safe Mgmt)  │ │(Query)     │
└──────────────┘ └─────────────┘ └────────────┘
```

### 2.2 Agent详细定义

#### **A. DAOgent (DAO Orchestration Agent)**
- **DID**: `did:wba:daogent.io:daogent:<dao-id>`
- **类实现**: 继承自 `ANP3xAgent`
- **职责**:
  - 管理单个DAO的完整生命周期
  - 持有DAO Agent钱包私钥（用于签名、部署合约）
  - 协调其他Agent完成复杂任务
  - 处理用户自然语言交互
  - 维护DAO状态（元数据、配置）
  
- **核心能力**:
  ```json
  {
    "capabilities": [
      "dao_initialization",
      "agent_wallet_management",
      "agent_coordination",
      "natural_language_processing"
    ]
  }
  ```

- **私钥管理**:
  - 每个DAO拥有独立的Agent钱包
  - 私钥加密存储（推荐：链上加密 or 硬件安全模块）
  - 仅在必要时解密使用（签名、部署）

---

#### **B. 财务Agent (Treasury Agent)**
- **DID**: `did:wba:daogent.io:treasury`
- **职责**:
  - 查询链上余额（ETH、ERC20代币）
  - 发起转账交易（生成交易数据）
  - **不持有私钥**，仅生成未签名交易

- **核心能力**:
  ```json
  {
    "capabilities": [
      "check_balance",
      "check_token_balance",
      "create_transfer_transaction",
      "estimate_gas"
    ],
    "methods": [
      {
        "name": "check_balance",
        "params": {
          "address": "string (0x...)"
        },
        "returns": {
          "eth_balance": "string",
          "tokens": [
            { "address": "string", "symbol": "string", "balance": "string" }
          ]
        }
      },
      {
        "name": "create_transfer_transaction",
        "params": {
          "from": "string",
          "to": "string",
          "amount": "string",
          "token": "string (optional)"
        },
        "returns": {
          "transactionData": "object",
          "estimatedGas": "string"
        }
      }
    ]
  }
  ```

---

#### **C. 多签服务Agent (MultiSig Service Agent)**
- **DID**: `did:wba:daogent.io:multisig-service`
- **职责**:
  - 生成多签交易提案
  - 创建签名页面链接（含QR码）
  - 跟踪签名进度
  - **不执行链上交易**，仅管理签名流程

- **核心能力**:
  ```json
  {
    "capabilities": [
      "create_signature_request",
      "generate_qr_code",
      "track_signature_progress",
      "notify_signers"
    ],
    "methods": [
      {
        "name": "create_signature_request",
        "params": {
          "daoId": "string",
          "transactionData": "object",
          "requiredSignatures": "number",
          "signers": ["string"]
        },
        "returns": {
          "requestId": "string",
          "signatureLink": "string (https://...)",
          "qrCode": "string (data:image/png;base64,...)",
          "expiresAt": "timestamp"
        }
      }
    ]
  }
  ```

---

#### **D. Safe管理Agent (Safe Management Agent)**
- **DID**: `did:wba:daogent.io:safe-manager`
- **职责**:
  - 部署Safe多签钱包
  - 查询Safe信息（owner列表、阈值）
  - 增加/删除签名人
  - 修改签名阈值

- **核心能力**:
  ```json
  {
    "capabilities": [
      "deploy_safe",
      "get_safe_info",
      "add_owner",
      "remove_owner",
      "change_threshold"
    ],
    "methods": [
      {
        "name": "deploy_safe",
        "params": {
          "owners": ["string"],
          "threshold": "number",
          "deployerPrivateKey": "string"
        },
        "returns": {
          "safeAddress": "string",
          "txHash": "string"
        }
      },
      {
        "name": "get_safe_info",
        "params": {
          "safeAddress": "string"
        },
        "returns": {
          "owners": ["string"],
          "threshold": "number",
          "nonce": "number"
        }
      }
    ]
  }
  ```

---

#### **E. 查询Agent (Query Agent)**
- **DID**: `did:wba:daogent.io:query`
- **职责**:
  - 通用区块链查询服务
  - 交易历史查询
  - 合约事件监听

- **核心能力**:
  ```json
  {
    "capabilities": [
      "get_transaction_history",
      "get_block_info",
      "query_contract_events",
      "get_token_info"
    ]
  }
  ```

---

### 2.3 通信协议

#### **A. ANP JSON-RPC 标准**

所有Agent间通信遵循 **JSON-RPC 2.0** 规范：

**请求示例**:
```json
{
  "jsonrpc": "2.0",
  "id": "req-12345",
  "method": "check_balance",
  "params": {
    "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb8"
  }
}
```

**响应示例**:
```json
{
  "jsonrpc": "2.0",
  "id": "req-12345",
  "result": {
    "eth_balance": "1.234",
    "tokens": [
      {
        "address": "0xTokenAddress",
        "symbol": "DAO",
        "balance": "1000.0"
      }
    ]
  }
}
```

**错误响应**:
```json
{
  "jsonrpc": "2.0",
  "id": "req-12345",
  "error": {
    "code": -32603,
    "message": "Internal error: insufficient balance",
    "data": { "address": "0x..." }
  }
}
```

---

#### **B. Agent发现机制**

每个Agent必须提供 **Agent Description Document (AD)**：

**端点**: `https://<agent-domain>/.well-known/agent-descriptions`

**响应格式**:
```json
{
  "@context": [
    "https://www.w3.org/ns/did/v1",
    "https://agent-network-protocol.com/contexts/v1"
  ],
  "id": "did:wba:daogent.io:treasury",
  "type": "Agent",
  "name": "Treasury Agent",
  "description": "Blockchain treasury management service",
  "version": "1.0.0",
  "capabilities": ["check_balance", "create_transfer_transaction"],
  "service": [
    {
      "id": "did:wba:daogent.io:treasury#rpc",
      "type": "JsonRpcService",
      "serviceEndpoint": "https://treasury.daogent.io/rpc"
    }
  ],
  "publicKey": "0x04ab34...",
  "created": "2025-01-31T00:00:00Z"
}
```

---

#### **C. Agent注册中心（Registry）**

**方案选择**: 混合模式
- **链下注册表**: 快速查询、开发阶段使用
- **链上注册表**: 去中心化、生产环境使用（推荐Base链）

**链上注册合约示例**:
```solidity
contract AgentRegistry {
    struct AgentInfo {
        string did;
        string endpoint;
        bytes32 descriptionHash;
        address owner;
        uint256 registeredAt;
    }
    
    mapping(string => AgentInfo) public agents;
    
    function registerAgent(string memory did, string memory endpoint, bytes32 hash) external;
    function updateEndpoint(string memory did, string memory newEndpoint) external;
    function getAgent(string memory did) external view returns (AgentInfo memory);
}
```

---

## 3. 工作流示例

### 场景：用户发起转账

```
┌──────┐  1. "转100 DAO代币给0x123"
│ 用户 ├───────────────────────────────┐
└──────┘                               │
                                       ▼
                            ┌──────────────────┐
                            │ DAO管理Agent      │
                            │ (理解意图)        │
                            └────────┬─────────┘
                                     │ 2. JSON-RPC Call
                                     ▼
                            ┌──────────────────┐
                            │ 财务Agent         │
                            │ create_transfer  │
                            └────────┬─────────┘
                                     │ 3. 返回交易数据
                                     ▼
                            ┌──────────────────┐
                            │ DAO管理Agent      │
                            │ (检查是否需要多签)│
                            └────────┬─────────┘
                                     │ 4. JSON-RPC Call
                                     ▼
                            ┌──────────────────┐
                            │ 多签服务Agent     │
                            │ create_signature │
                            └────────┬─────────┘
                                     │ 5. 返回签名链接
                                     ▼
                            ┌──────────────────┐
                            │ DAO管理Agent      │
                            │ (通知用户)        │
                            └────────┬─────────┘
                                     │
                                     ▼
┌──────┐  6. "✅ 请扫码签名: [QR]"
│ 用户 │◄───────────────────────────────┘
└──────┘
```

---

## 4. 数据存储设计

### 4.1 存储分层

```
┌─────────────────────────────────────┐
│         链上存储 (Base Chain)        │
│  - Agent注册信息                    │
│  - DAO配置（Safe地址、阈值）          │
│  - 代币合约地址                      │
│  - 多签交易哈希                      │
└─────────────────────────────────────┘
                 │
┌─────────────────────────────────────┐
│      链下存储 (PostgreSQL/IPFS)     │
│  - 签名请求元数据                    │
│  - 聊天历史                         │
│  - Agent事件日志                     │
│  - 缓存数据                         │
└─────────────────────────────────────┘
```

### 4.2 链上数据合约示例

```solidity
contract DAORegistry {
    struct DAOConfig {
        string daoId;
        address safeAddress;
        uint256 threshold;
        address[] owners;
        address tokenAddress;
        string agentDID;
        uint256 createdAt;
    }
    
    mapping(string => DAOConfig) public daos;
    
    event DAORegistered(string indexed daoId, address indexed safeAddress);
    event ConfigUpdated(string indexed daoId, uint256 newThreshold);
    
    function registerDAO(string memory daoId, DAOConfig memory config) external;
    function updateThreshold(string memory daoId, uint256 newThreshold) external;
}
```

---

## 5. 安全设计

### 5.1 私钥管理

**DAO Agent钱包私钥存储方案**:

1. **开发环境**: 加密存储在环境变量
   ```bash
   AGENT_PRIVATE_KEY_ENCRYPTED=<AES加密后的私钥>
   ENCRYPTION_KEY=<从Secret管理服务获取>
   ```

2. **生产环境**: 推荐方案
   - **硬件安全模块 (HSM)**（如AWS KMS、Google Cloud KMS）
   - **链上加密存储**（使用阈值签名方案TSS）

### 5.2 Agent认证

**DID-Based Authentication**:
```typescript
// Agent A 调用 Agent B 时附带签名
const request = {
  jsonrpc: "2.0",
  id: "req-123",
  method: "check_balance",
  params: { address: "0x..." },
  auth: {
    did: "did:wba:daogent.io:dao:123",
    signature: "0xSignature...",
    timestamp: 1706745600
  }
};

// Agent B 验证签名
function verifyRequest(request) {
  const message = JSON.stringify({
    method: request.method,
    params: request.params,
    timestamp: request.auth.timestamp
  });
  
  const signer = ethers.verifyMessage(message, request.auth.signature);
  const publicKey = resolveDidToPublicKey(request.auth.did);
  
  return signer === publicKey;
}
```

---

## 6. 技术栈

### 6.1 Agent后端

```
- Runtime: Node.js 20+ / Bun
- Framework: Express / Fastify
- Language: TypeScript
- Blockchain: ethers.js v6
- Safe SDK: @safe-global/protocol-kit
- Database: PostgreSQL (Drizzle ORM)
- Cache: Redis (可选)
```

### 6.2 ANP协议实现

```typescript
// ANP3xAgent 抽象基类（已实现）
export abstract class ANP3xAgent {
  getDID(): string;
  getCapabilities(): string[];
  handleJsonRpc(request: JsonRpcRequest): Promise<JsonRpcResponse>;
  getAgentDescriptionDocument(): Promise<AgentDescription>;
  
  // 子类需实现
  protected abstract getCapabilities(): string[];
}

// DAOgent 实现示例
export class DAOgent extends ANP3xAgent {
  protected getCapabilities(): string[] {
    return [
      "dao_orchestration",
      "chat_interface",
      "treasury_coordination",
      "safe_coordination"
    ];
  }
}
```

---

## 7. 部署架构

### 7.1 微服务部署（推荐）

```
┌─────────────────────────────────────────────┐
│           Replit Deployments                │
│                                             │
│  ┌───────────┐  ┌───────────┐  ┌─────────┐ │
│  │ DAO Agent │  │ Treasury  │  │ MultiSig│ │
│  │ (Autoscale│  │   Agent   │  │  Agent  │ │
│  │   VM)     │  │ (Reserved │  │(Reserved│ │
│  └─────┬─────┘  │    VM)    │  │   VM)   │ │
│        │        └─────┬─────┘  └────┬────┘ │
│        │              │             │      │
│        └──────────────┴─────────────┘      │
│                       │                    │
└───────────────────────┼────────────────────┘
                        │
                ┌───────▼──────┐
                │ Base Sepolia │
                │   (链上)      │
                └──────────────┘
```

### 7.2 Agent端点配置

```yaml
# agent-registry.yaml
agents:
  - did: did:wba:daogent.io:dao:123
    endpoint: https://dao-agent-123.replit.app/rpc
    
  - did: did:wba:daogent.io:treasury
    endpoint: https://treasury-agent.replit.app/rpc
    
  - did: did:wba:daogent.io:multisig-service
    endpoint: https://multisig-service.replit.app/rpc
    
  - did: did:wba:daogent.io:safe-manager
    endpoint: https://safe-manager.replit.app/rpc
```

---

## 8. 开发路线图

### Phase 1: 基础设施 (Week 1-2)
- [ ] 实现ANP JSON-RPC服务器框架
- [ ] 创建Agent注册中心（链下版本）
- [ ] 部署Agent发现服务

### Phase 2: 核心Agent (Week 3-4)
- [ ] 财务Agent（查询、转账）
- [ ] Safe管理Agent（部署、配置）
- [ ] 多签服务Agent（签名流程）

### Phase 3: DAO Agent (Week 5-6)
- [ ] DAO管理Agent（协调器）
- [ ] 私钥管理方案实现
- [ ] 自然语言处理集成

### Phase 4: 链上集成 (Week 7-8)
- [ ] 部署链上Agent注册合约
- [ ] 部署DAO配置合约
- [ ] 迁移数据到链上

### Phase 5: 测试与优化 (Week 9-10)
- [ ] 集成测试
- [ ] 安全审计
- [ ] 性能优化

---

## 9. 未解决问题（待讨论）

### 9.1 Agent粒度
- **问题**: 是否需要更细的Agent划分？
  - 独立的查询Agent？
  - 独立的代币部署Agent？
  
- **建议**: 先实现5个核心Agent，根据使用情况再拆分

### 9.2 状态同步
- **问题**: Agent之间如何同步DAO状态？
  - 方案A: 事件驱动（WebSocket推送）
  - 方案B: 轮询链上数据
  - 方案C: 混合（关键数据链上，实时数据推送）
  
- **建议**: 采用方案C

### 9.3 跨网络调用
- **问题**: Agent部署在不同网络时如何通信？
  - 需要API Gateway？
  - 需要Service Mesh？
  
- **建议**: 先支持同一网络内调用，后续扩展

### 9.4 错误恢复
- **问题**: Agent调用失败时的重试策略？
  - 自动重试次数？
  - 降级方案？
  
- **建议**: 实现指数退避重试 + 断路器模式

---

## 10. 参考资料

- [ANP协议规范](https://agent-network-protocol.com)
- [DID-WBA标准](https://www.w3.org/TR/did-core/)
- [JSON-RPC 2.0规范](https://www.jsonrpc.org/specification)
- [Safe Protocol Kit文档](https://docs.safe.global/sdk/protocol-kit)
- [Base链开发文档](https://docs.base.org)

---

## 附录A: Agent能力矩阵

| Agent类型 | 持有私钥 | 部署合约 | 签名交易 | 查询链上 | 跨Agent调用 |
|----------|---------|---------|---------|---------|-----------|
| DAO Agent | ✅ | ✅ | ✅ | ✅ | ✅ (发起方) |
| 财务Agent | ❌ | ❌ | ❌ | ✅ | ✅ (被调用) |
| 多签服务Agent | ❌ | ❌ | ❌ | ❌ | ✅ (被调用) |
| Safe管理Agent | ❌ | ✅ (代理) | ❌ | ✅ | ✅ (被调用) |
| 查询Agent | ❌ | ❌ | ❌ | ✅ | ✅ (被调用) |

---

**文档结束**
