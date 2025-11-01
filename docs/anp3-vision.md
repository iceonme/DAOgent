
# ANP3: 下一代Web3 Agent通信协议

## 🎯 愿景

ANP3 是一个专为 Web3 生态设计的去中心化Agent通信协议，相比标准ANP具有以下核心优势：

- **原生Web3**: 钱包、支付、链上身份是协议一等公民，而非扩展
- **经济激励**: 内置Token经济模型，Agent服务自动定价和结算
- **去中心化发现**: 基于智能合约的Agent注册中心，无需中心化服务器
- **跨链支持**: 多链身份聚合，一个Agent可在多条链上运行
- **自主治理**: 协议演进由社区投票决定

---

## 🆚 ANP vs ANP3 对比

| 特性 | ANP 1.0 | ANP-X (过渡) | ANP3 (目标) |
|------|---------|--------------|-------------|
| **身份系统** | DID-WBA | DID-WBA | `did:anp3:base:0x...` |
| **发现机制** | HTTP `.well-known` | HTTP + 链上注册 | 纯链上注册表 |
| **支付协议** | ❌ | x402扩展 | 原生支付层 |
| **域名系统** | ❌ | ANS扩展 | ANP3 Name Service |
| **活动记录** | 本地日志 | 可选链上记账 | 强制链上记录 |
| **多签支持** | ❌ | ❌ | 原生Safe集成 |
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

**与x402的区别**:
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
        string indexed callerDID,
        string indexed calleeDID,
        string method,
        uint256 cost,
        uint256 timestamp
    );
    
    function logCall(
        string memory calleeDID,
        string memory method,
        uint256 cost
    ) external {
        emit AgentCall(
            msg.sender.did(),
            calleeDID,
            method,
            cost,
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

### 6. Token经济模型

**$ANP3代币**:
- **总量**: 1,000,000,000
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

### 7. 跨链通信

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

### **阶段1**: ANP-X验证期 (当前-3个月)
- 实现钱包扩展
- 测试x402支付
- 验证ANS可行性
- 收集痛点

### **阶段2**: ANP3设计期 (3-6个月)
- 完成协议规范文档
- 设计智能合约架构
- 社区反馈和改进
- 安全审计

### **阶段3**: ANP3实施期 (6-12个月)
- 部署核心合约
- 迁移现有Agent
- 发布SDK和工具
- 启动激励计划

### **阶段4**: ANP3生态期 (12个月+)
- 第三方Agent接入
- 跨链扩展
- DAO治理移交
- 开源社区运营

---

## 📊 成功指标

**短期 (6个月)**:
- [ ] 100+ Agent注册
- [ ] 10,000+ 跨Agent调用
- [ ] 3条链支持 (Base, Ethereum, Polygon)

**中期 (12个月)**:
- [ ] 1,000+ Agent注册
- [ ] 100,000+ 日调用量
- [ ] $1M+ 协议内交易量

**长期 (24个月)**:
- [ ] 10,000+ Agent注册
- [ ] 成为Web3 Agent事实标准
- [ ] 协议完全去中心化治理

---

## 🤝 与ANP的关系

ANP3 **不是ANP的竞争对手**，而是Web3场景的专业化版本：

| 场景 | 推荐协议 |
|------|----------|
| Web2 Agent通信 | ANP 1.0 |
| 混合场景（需兼容） | ANP-X |
| 纯Web3场景 | ANP3 |
| DAO管理Agent | ANP3 ⭐ |

**贡献策略**:
- ANP-X的成熟功能可以提PR给ANP官方
- ANP3独立演进，保持自主权
- 提供ANP→ANP3迁移工具

---

## 🏛️ 协议治理机制

### ANP3 改进提案流程 (AIP - ANP3 Improvement Proposal)

#### 提案类型

- **核心协议**: DID 格式、支付层、域名系统
- **标准扩展**: 可选功能模块
- **流程改进**: 治理流程本身的优化
- **信息性**: 不改变代码的设计文档

#### 提案流程

```
草稿 → 讨论 → 评审 → 投票 → 实施 → 完成
 │      │      │      │      │      │
 2周    2周    1周    1周   3-6月  归档
```

**详细步骤**:

1. **草稿阶段 (2 周)**
   - 提交者在社区论坛发起讨论
   - 使用 AIP 模板编写提案
   - 收集初步反馈

2. **讨论阶段 (2 周)**
   - 社区公开讨论
   - 技术可行性分析
   - 修改提案内容
   - 至少 3 位社区成员支持才能进入评审

3. **评审阶段 (1 周)**
   - 核心开发团队技术评审
   - 安全影响评估
   - 经济模型分析
   - 给出评审意见（通过/需修改/拒绝）

4. **投票阶段 (1 周)**
   - $ANP3 代币持有者投票
   - 投票权重 = 代币数量
   - 需要 >67% 赞成票通过
   - 需要 >10% 代币参与投票（避免低参与率通过）

5. **实施阶段 (3-6 个月)**
   - 分配开发资源
   - 编写代码和测试
   - 部署到测试网验证
   - 准备迁移工具

6. **完成阶段**
   - 主网部署
   - 更新文档
   - 社区公告
   - 归档提案

#### 快速通道 (Fast Track)

紧急安全修复可以走快速通道：
- 跳过讨论阶段
- 核心团队紧急评审（24 小时内）
- 简化投票（48 小时，>50% 通过）
- 立即实施

**触发条件**:
- 发现严重安全漏洞
- 核心合约存在资金风险
- 网络完全中断

#### 提案模板

```markdown
---
AIP: <编号>
标题: <简短描述>
作者: <GitHub 用户名>
状态: Draft | Review | Voting | Accepted | Rejected
类型: Core | Extension | Process | Informational
创建时间: YYYY-MM-DD
---

## 摘要
一句话说明提案内容

## 动机
为什么需要这个改动？解决什么问题？

## 规范
详细技术设计，包括：
- 接口定义
- 数据结构
- 执行流程
- 错误处理

## 向后兼容性
- 是否破坏现有功能？
- 迁移路径是什么？
- 需要多长过渡期？

## 测试用例
如何验证提案是否正确实现？

## 安全考虑
潜在的安全风险和缓解措施

## 经济影响
对 $ANP3 代币经济的影响

## 实施计划
- 开发时间估算
- 需要的资源
- 里程碑

## 版权
CC0 (公共领域)
```

### 紧急暂停机制

当发现严重问题时，可以暂停协议部分功能：

**触发条件**:
- 智能合约存在资金风险
- 发现严重安全漏洞
- 网络遭受攻击

**执行流程**:
1. 多签钱包 (3/5) 批准暂停
2. 立即冻结相关功能
3. 24 小时内发布公告
4. 社区紧急投票决定后续措施

**暂停权限**:
- **初期**: 核心团队多签钱包
- **成熟期**: 去中心化治理合约
- **最终**: 完全移除暂停功能（不可逆）

### 协议升级机制

#### 链下协议升级
- 发布新版本 SDK
- 向后兼容旧版本（至少 6 个月）
- 提供迁移文档

#### 链上合约升级

**使用代理模式 (UUPS Proxy)**:

```solidity
contract ANP3RegistryProxy {
    address public implementation;
    
    function upgradeTo(address newImpl) external {
        require(governance.isApproved(newImpl));
        implementation = newImpl;
    }
}
```

**升级流程**:
1. 提交 AIP 提案
2. 社区投票通过
3. 部署新实现合约
4. 审计新合约
5. 通过代理升级
6. 监控 24 小时
7. 确认无误后归档

**紧急回滚**:
- 保留旧实现合约地址
- 多签可在 48 小时内回滚
- 回滚后重新走治理流程

### 治理代币 ($ANP3)

**投票权计算**:
```
投票权 = 持有代币数量 × 时间权重
时间权重 = min(持有天数 / 365, 2.0)
```

**激励机制**:
- 参与投票奖励: 0.1% 年化
- 提出被采纳的 AIP: 1000 $ANP3
- 发现安全漏洞: 最高 100,000 $ANP3

**反作恶机制**:
- 提交恶意提案: 惩罚 10,000 $ANP3
- 投票后立即抛售: 锁定期 7 天
- 女巫攻击: 最低质押 1000 $ANP3

---

## 📜 知识产权策略

**ANP-X阶段**: MIT许可证（兼容ANP）

**ANP3阶段**: 
- 协议规范：CC BY-SA 4.0（开放但需注明来源）
- 核心合约：GPL-3.0（防止闭源分叉）
- SDK/工具：Apache 2.0（鼓励商业使用）

**商标保护**: 注册"ANP3"商标，防止仿冒

---

**维护者**: DAOgent Core Team  
**联系方式**: [待定]  
**贡献指南**: [待定]
