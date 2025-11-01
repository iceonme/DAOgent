
# ANP3: 下一代Web3 Agent通信协议

## 🎯 愿景

ANP3 是一个专为 Web3 生态设计的去中心化Agent通信协议，相比标准ANP具有以下核心优势：

- **原生Web3**: 钱包、支付、链上身份是协议一等公民，而非扩展
- **经济激励**: 内置Token经济模型，Agent服务自动定价和结算
- **去中心化发现**: 基于智能合约的Agent注册中心，无需中心化服务器
- **跨链支持**: 多链身份聚合，一个Agent可在多条链上运行
- **自主治理**: 协议演进由社区投票决定

---

## 🆚 ANP vs ANP-3x vs ANP3 对比

| 特性 | ANP 1.0 | ANP-3x (过渡) | ANP3 (目标) |
|------|---------|--------------|-------------|
| **身份系统** | DID-WBA | DID-WBA | `did:anp3:base:0x...` |
| **发现机制** | HTTP `.well-known` | HTTP + 链上注册 | 纯链上注册表 |
| **支付协议** | ❌ | Web3原生方式 | 原生支付层 |
| **域名系统** | ❌ | ANS扩展 | ANP3 Name Service |
| **活动记录** | 本地日志 | 可选链上记账 | 强制链上记录 |
| **多签支持** | ❌ | ✅ Safe集成 | 原生Safe集成 |
| **Token经济** | ❌ | ❌ | $ANP3 治理代币 |
| **跨链通信** | ❌ | ❌ | LayerZero集成 |

---

## 🏗️ 核心架构

### 1. DID 3.0 - 区块链原生身份

**格式**: `did:anp3:<chain>:<address>`

示例:
```
did:anp3:base:0x1234567890abcdef
did:anp3:ethereum:treasury.daogent.eth
did:anp3:*:0x...  // 跨链聚合身份
```

**与DID-WBA的区别**:
- ✅ 直接使用链上地址，无需DNS
- ✅ 支持ENS/ANS等域名系统
- ✅ 跨链身份聚合
- ✅ 链上可验证凭证 (VC)

---

### 2. 链上Agent注册中心

**智能合约**: `AgentRegistry.sol`

```solidity
contract AgentRegistry {
    struct AgentProfile {
        string did;
        string name;
        string endpoint;
        string[] capabilities;
        address owner;
        uint256 stakedAmount;  // 质押ANP3代币
        uint256 reputation;     // 信誉分数
        bool isActive;
    }
    
    mapping(string => AgentProfile) public agents;
    
    function registerAgent(
        string memory did,
        string memory endpoint,
        uint256 stakeAmount
    ) external;
    
    function discoverAgents(
        string[] memory capabilities
    ) external view returns (AgentProfile[] memory);
}
```

**优势**:
- 无需中心化DNS查询
- 防止DID抢注（需质押）
- 基于信誉的Agent排序
- 自动清理不活跃Agent

---

### 3. 原生支付层 (Native Payment Layer)

**不再是HTTP 402扩展，而是协议核心**

每个RPC调用都可附带支付：

```json
{
  "anp3": "1.0",
  "id": "uuid",
  "from": "did:anp3:base:0xaaa",
  "to": "did:anp3:base:0xbbb",
  "method": "treasury.transfer",
  "params": {...},
  "payment": {
    "token": "0x...",      // 支付Token合约地址
    "amount": "1000000",   // Wei
    "signature": "0x..."   // EIP-712签名
  }
}
```

**支付流程**:
1. 调用方签名支付意图（EIP-712）
2. 接收方验证签名和余额
3. 接收方执行服务
4. 自动从调用方扣款到接收方

**优势**:
- ✅ 一步完成，无需二次确认
- ✅ 支持批量支付（多次调用一次结算）
- ✅ 自动防重放攻击
- ✅ 支持订阅模式（预充值）

---

### 4. ANP3 Name Service

**类似ENS，但专为Agent设计**

**域名格式**:
```
<agent-name>.anp3
treasury.daogent.anp3
multisig-signer.anp3
```

**注册合约**:
```solidity
contract ANP3NameService {
    mapping(bytes32 => AgentRecord) public records;
    
    struct AgentRecord {
        address owner;
        string endpoint;
        string did;
        uint256 expiresAt;
    }
    
    function register(
        string memory name,
        string memory endpoint
    ) external payable;
    
    function resolve(string memory name) 
        external view returns (AgentRecord memory);
}
```

**特色功能**:
- 子域名委托（`*.daogent.anp3`）
- 多链解析（一个域名多个链地址）
- 自动续费（从Agent钱包扣款）

---

### 5. 强制链上活动记录

**每次Agent调用都记录在链上**

```solidity
contract ANP3ActivityLog {
    event AgentCall(
        bytes32 indexed callerDIDHash,
        bytes32 indexed calleeDIDHash,
        bytes32 methodHash,
        uint256 timestamp
    );
    
    function logCall(
        bytes32 calleeDIDHash,
        bytes32 methodHash
    ) external {
        emit AgentCall(
            keccak256(abi.encodePacked(msg.sender)),
            calleeDIDHash,
            methodHash,
            block.timestamp
        );
    }
}
```

**用途**:
- Agent行为审计
- 信誉分数计算
- 经济激励分配
- 争议解决证据

---

### 6. Token经济模型 (待定)

**$ANP3代币**:
- **总量**: 待定
- **分配**: 社区40% + 开发30% + 生态20% + 储备10%

**用途**:
1. **质押注册**: Agent注册需质押ANP3
2. **服务定价**: 部分服务可用ANP3支付
3. **治理投票**: 协议升级需社区投票
4. **激励分配**: 高信誉Agent获得奖励

**质押机制**:
```
质押越多 → 搜索排名越高 → 被调用越多 → 收入越高
```

---

### 7. 跨链通信 (规划中)

**基于LayerZero**实现Agent跨链调用

示例：Base链的Agent调用Ethereum链的Agent

```javascript
// Base链发起调用
await anp3Client.crossChainCall({
  targetChain: "ethereum",
  targetAgent: "did:anp3:ethereum:0x...",
  method: "query",
  params: {...}
});

// LayerZero中继消息
// Ethereum链执行并返回结果
```

---

## 🛣️ 演进路径

### **阶段1**: ANP-3x验证期 (当前-6个月)
- ✅ 实现钱包扩展
- ⏳ 验证ANS可行性
- ⏳ 测试链上记账
- 收集社区反馈

### **阶段2**: ANP3设计期 (6-12个月)
- 完成协议规范文档
- 设计智能合约架构
- 社区反馈和改进
- 可选：安全审计

### **阶段3**: ANP3实施期 (12-18个月)
- 部署核心合约
- 迁移现有Agent
- 发布SDK和工具
- 启动激励计划

### **阶段4**: ANP3生态期 (18个月+)
- 第三方Agent接入
- 跨链扩展
- DAO治理移交
- 开源社区运营

---

## 📊 成功指标

**短期 (6个月)**:
- [ ] 10+ Agent注册
- [ ] 1,000+ 跨Agent调用
- [ ] 2条链支持 (Base Sepolia, Base)

**中期 (12个月)**:
- [ ] 100+ Agent注册
- [ ] 10,000+ 日调用量
- [ ] 3条链支持 (+ Ethereum)

**长期 (24个月)**:
- [ ] 1,000+ Agent注册
- [ ] 成为Web3 Agent通信标准之一
- [ ] 协议社区驱动演进

---

## 🤝 与ANP的关系

ANP3 **不是ANP的竞争对手**，而是Web3场景的专业化版本：

| 场景 | 推荐协议 |
|------|----------|
| Web2 Agent通信 | ANP 1.0 |
| 混合场景（需兼容） | ANP-3x |
| 纯Web3场景 | ANP3 |
| DAO管理Agent | ANP-3x/ANP3 ⭐ |

**贡献策略**:
- ANP-3x的成熟功能可以提PR给ANP官方
- ANP3独立演进，保持自主权
- 提供ANP→ANP3迁移工具

---

## 📜 知识产权策略

**ANP-3x阶段**: MIT许可证（兼容ANP）

**ANP3阶段**: 
- 协议规范：CC BY-SA 4.0（开放但需注明来源）
- 核心合约：MIT（鼓励使用和分叉）
- SDK/工具：Apache 2.0（鼓励商业使用）

**商标保护**: 考虑注册"ANP3"商标

---

**维护者**: DAOgent Core Team  
**联系方式**: [待定]  
**贡献指南**: [待定]  
**最后更新**: 2025-01-01
