
# DID 和 ANS 核心设计决策

## 📋 文档目的

本文档记录 ANP3 协议中最关键的两个基础设施的设计决策:
- **DID (Decentralized Identifier)**: Agent 的唯一身份标识
- **ANS (Agent Name Service)**: Agent 域名解析系统

这些决策将影响整个协议的架构,需要社区充分讨论后确定。

---

## 🎯 核心问题清单

### 问题 1: DID 格式演进路径

**当前状态** (ANP-3x):
```
did:wba:marsdao.base:coordinator
```

**目标状态** (ANP3):
```
did:anp3:base:0x1234567890abcdef
```

#### 待决策点

##### 1.1 DID 是否包含链名称?

**方案 A: 包含链名称** (推荐)
```typescript
did:anp3:base:0x1234...      // Base 链
did:anp3:ethereum:0x1234... // Ethereum 链
did:anp3:arbitrum:0x1234... // Arbitrum 链
```

**优点**:
- ✅ 明确指示 Agent 所在链
- ✅ 避免不同链上相同地址的冲突
- ✅ 便于链上验证和解析

**缺点**:
- ❌ 同一钱包在多链需要多个 DID
- ❌ 用户需要记住使用哪条链

**方案 B: 不包含链名称**
```typescript
did:anp3:0x1234...  // 通用,不指定链
```

**优点**:
- ✅ 跨链统一身份
- ✅ 用户体验更简单

**缺点**:
- ❌ 无法区分不同链上的同地址账户
- ❌ 解析时需要额外查询所有链
- ❌ 可能导致安全问题

**方案 C: 混合模式** (灵活但复杂)
```typescript
did:anp3:base:0x1234...     // 单链 Agent
did:anp3:*:0x1234...        // 跨链聚合身份
```

**优点**:
- ✅ 兼顾单链和跨链需求
- ✅ 灵活性最高

**缺点**:
- ❌ 复杂度增加
- ❌ 需要额外的聚合证明机制

---

##### 1.2 如何处理合约钱包 (Safe, Gnosis)?

**背景**: 
- Safe 多签钱包是合约地址,不是 EOA
- 需要区分普通钱包和多签钱包
- 多签钱包有 threshold、owners 等特殊属性

**方案 A: 使用类型前缀**
```typescript
did:anp3:base:eoa:0x1234...      // 普通钱包
did:anp3:base:safe:0x5678...     // Safe 钱包
did:anp3:base:gnosis:0xabcd...   // Gnosis Safe
```

**优点**:
- ✅ DID 中明确表示钱包类型
- ✅ 便于快速识别

**缺点**:
- ❌ DID 格式变长
- ❌ 需要维护钱包类型清单

**方案 B: 使用查询参数**
```typescript
did:anp3:base:0x5678...?type=safe&threshold=2
```

**优点**:
- ✅ 核心 DID 保持简洁
- ✅ 灵活扩展属性

**缺点**:
- ❌ DID 解析复杂度增加
- ❌ 查询参数可能被截断

**方案 C: 不在 DID 中区分**
```typescript
did:anp3:base:0x5678...
// 通过 DID Document 的 metadata 表示类型
```

**优点**:
- ✅ DID 格式最简洁
- ✅ 类型信息在 DID Document 中

**缺点**:
- ❌ 需要额外查询才能知道类型
- ❌ 某些场景无法仅通过 DID 判断

---

##### 1.3 跨链身份如何聚合?

**场景**: 同一个钱包地址在多条链上部署

**方案 A: 主链 + 副链引用**
```typescript
// 主链 DID (用户选择)
did:anp3:base:0x1234...

// 副链只是引用
did:anp3:ethereum:0x1234... 
  → sameAs: did:anp3:base:0x1234...
```

**优点**:
- ✅ 概念清晰,有主次之分
- ✅ 用户选择主要使用的链

**缺点**:
- ❌ 需要用户决定主链
- ❌ 主链变更时需要迁移

**方案 B: 聚合 DID**
```typescript
did:anp3:*:0x1234...

// 解析返回所有链
{
  "id": "did:anp3:*:0x1234...",
  "chains": {
    "base": { "address": "0x1234...", "verified": true },
    "ethereum": { "address": "0x1234...", "verified": true }
  }
}
```

**优点**:
- ✅ 平等对待所有链
- ✅ 无需指定主链

**缺点**:
- ❌ 需要跨链验证机制
- ❌ 解析复杂度高

**方案 C: 联邦 DID**
```typescript
did:anp3:federation:0x1234...

// 背后是一个智能合约管理的联邦身份
contract FederatedIdentity {
  mapping(address => Chain[]) public chains;
  mapping(address => bytes) public proofs;
}
```

**优点**:
- ✅ 链上可验证
- ✅ 去中心化管理

**缺点**:
- ❌ 需要额外的智能合约
- ❌ Gas 成本较高

---

### 问题 2: ANS 域名系统设计

#### 待决策点

##### 2.1 ANS 是独立系统还是 ENS 的扩展?

**方案 A: 独立 ANS 系统**
```solidity
contract ANP3NameService {
    mapping(bytes32 => AgentRecord) public records;
    
    function register(string memory name) external payable {
        // agent-name.anp3
    }
}
```

**优点**:
- ✅ 完全自主控制
- ✅ 针对 Agent 场景优化
- ✅ 独立治理和升级

**缺点**:
- ❌ 需要从零建设基础设施
- ❌ 用户需要单独注册
- ❌ 生态系统需要时间建立

**方案 B: ENS 子域名**
```
agent-name.anp3.eth
```

**优点**:
- ✅ 利用 ENS 现有基础设施
- ✅ ENS 用户可直接使用
- ✅ 兼容以太坊生态

**缺点**:
- ❌ 受限于 ENS 治理
- ❌ 需要获得 .anp3 顶级域
- ❌ 功能扩展受限

**方案 C: 混合模式** (推荐)
```typescript
// 支持两种格式
treasury.daogent.anp3    → did:anp3:base:0x1234...      // 原生 ANS
treasury.daogent.eth     → did:anp3:ethereum:0x1234...  // ENS 兼容
```

**实现**:
```typescript
class ANSResolver {
  async resolve(name: string): Promise<DIDDocument> {
    if (name.endsWith('.anp3')) {
      return this.resolveANP3Native(name);
    } else if (name.endsWith('.eth')) {
      return this.resolveENS(name);
    } else if (name.endsWith('.base')) {
      return this.resolveBasename(name);
    }
    throw new Error('Unsupported domain');
  }
}
```

**优点**:
- ✅ 最大兼容性
- ✅ 用户自由选择
- ✅ 利用现有基础设施

**缺点**:
- ❌ 实现复杂度较高
- ❌ 需要维护多套解析逻辑

---

##### 2.2 域名注册经济模型

**问题**: 如何防止域名抢注和垃圾注册?

**方案 A: 分级定价**
```solidity
function getRegistrationFee(string memory name) public view returns (uint256) {
  uint256 length = bytes(name).length;
  if (length <= 3) return 0.1 ether;  // 短域名贵
  if (length <= 5) return 0.01 ether;
  return 0.001 ether;  // 长域名便宜
}
```

**优点**:
- ✅ 抑制短域名抢注
- ✅ 长域名成本低

**缺点**:
- ❌ 一次性费用,缺乏持续激励

**方案 B: 质押模型**
```solidity
// 注册时质押代币,注销时退回
mapping(bytes32 => uint256) public stakes;

function register(string memory name) external payable {
  uint256 stakeAmount = getMinimumStake(name);
  anp3Token.transferFrom(msg.sender, address(this), stakeAmount);
  stakes[nameHash] = stakeAmount;
}
```

**优点**:
- ✅ 可退回,降低用户成本
- ✅ 抑制恶意注册

**缺点**:
- ❌ 需要 ANP3 代币
- ❌ 用户资金被锁定

**方案 C: 混合模型** (推荐)
```
注册费 (一次性) + 质押 (可退回) + 活跃度检测
```

**实现**:
- 注册时支付 0.001 ETH (一次性,不退回)
- 质押 100 ANP3 (注销时退回)
- 365 天无活动,质押被扣除 50%

**优点**:
- ✅ 多重防护机制
- ✅ 鼓励活跃使用
- ✅ 合理成本

**缺点**:
- ❌ 机制较复杂

---

##### 2.3 域名所有权模型

**方案 A: 年费制 (类似 ENS)**
```typescript
interface ANSRecord {
  expiresAt: number;  // 过期时间
  renewalFee: bigint; // 续费价格
}
```

**优点**:
- ✅ 类似传统域名,用户熟悉
- ✅ 协议有持续收入

**缺点**:
- ❌ 用户需要定期续费
- ❌ 忘记续费导致域名丢失

**方案 B: 永久所有权 + 活跃度检测**
```typescript
interface ANSRecord {
  lastActiveAt: number;
  owner: string;
  // 365 天不活跃可被回收
}
```

**优点**:
- ✅ 无需续费,用户体验好
- ✅ 自动清理僵尸域名

**缺点**:
- ❌ 协议无持续收入
- ❌ "活跃"定义需要明确

**方案 C: 可选订阅**
```
免费注册 + 可选付费订阅高级功能
```

**优点**:
- ✅ 降低进入门槛
- ✅ 高级用户付费

**缺点**:
- ❌ 需要设计高级功能

---

### 问题 3: DID 和 ANS 的关系

#### 待决策点

##### 3.1 DID 是主键还是 ANS 是主键?

**方案 A: DID 为主,ANS 为辅** (推荐)
```typescript
// DID 是唯一不变标识
did:anp3:base:0x1234...

// ANS 只是友好别名
treasury.daogent.anp3 → did:anp3:base:0x1234...
```

**优点**:
- ✅ DID 不可变,更稳定
- ✅ ANS 域名可以转移/变更
- ✅ 符合去中心化身份原则

**缺点**:
- ❌ 用户记忆 DID 困难

**方案 B: ANS 为主,DID 为辅**
```typescript
// 域名是主标识
treasury.daogent.anp3

// DID 只是技术实现
did:anp3:ans:treasury.daogent.anp3
```

**优点**:
- ✅ 用户友好
- ✅ 类似 Web2 体验

**缺点**:
- ❌ 域名可能过期/转移
- ❌ 身份不稳定
- ❌ 违背 DID 原则

**方案 C: 双向绑定** (推荐)
```typescript
// 注册时同时获得
DID: did:anp3:base:0x1234...
ANS: treasury.daogent.anp3

// 双向解析
resolveDID('did:anp3:base:0x1234...') 
  → { address: '0x1234...', ans: 'treasury.daogent.anp3' }

resolveANS('treasury.daogent.anp3') 
  → { did: 'did:anp3:base:0x1234...', address: '0x1234...' }

// ANS 可转移,但 DID 不变
```

**优点**:
- ✅ 兼顾稳定性和易用性
- ✅ DID 作为永久标识
- ✅ ANS 作为友好别名

**缺点**:
- ❌ 实现复杂度增加

---

## 🗳️ 决策流程

### 阶段 1: 社区讨论 (2 周)
- [ ] 在 GitHub Discussions 发起投票
- [ ] 收集社区意见和建议
- [ ] 记录反对意见和替代方案

### 阶段 2: 技术验证 (2 周)
- [ ] 实现各方案的 PoC (概念验证)
- [ ] 性能测试和成本分析
- [ ] 安全审计初步评估

### 阶段 3: 核心团队决策 (1 周)
- [ ] 综合社区意见和技术验证结果
- [ ] 核心团队投票决定
- [ ] 发布决策公告

### 阶段 4: 规范编写 (2 周)
- [ ] 更新 ANP3 协议规范
- [ ] 编写实施指南
- [ ] 创建迁移工具文档

---

## 📊 决策记录

### 决策 #1: [待定]

**问题**: DID 格式是否包含链名称?

**决策**: [待投票]

**理由**: [待填写]

**影响**: [待评估]

**反对意见**: [待记录]

---

### 决策 #2: [待定]

**问题**: ANS 是独立系统还是 ENS 扩展?

**决策**: [待投票]

**理由**: [待填写]

**影响**: [待评估]

**反对意见**: [待记录]

---

## 🔗 相关文档

- [ANP-3x 规范](./anp-3x-specification.md)
- [ANP3 愿景](./anp3-vision.md)
- [开发路线图](./development-roadmap.md)
- [协议变更日志](./protocol-change-log.md)

---

## 💬 参与讨论

**GitHub Discussions**: [待创建]  
**Discord 频道**: [待创建]  
**社区投票**: [待创建]

---

**创建日期**: 2025-01-01  
**最后更新**: 2025-01-01  
**下次评审**: [待定]  
**维护者**: DAOgent Core Team
