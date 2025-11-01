
# ANP-X/ANP3 协议变更日志

## 📋 说明

本文档记录 ANP-X 和 ANP3 协议的所有重要变更，包括：
- 新增功能
- 破坏性改动
- 废弃的特性
- Bug 修复
- 设计决策及其原因

**版本规则**:
- **Patch (0.0.x)**: Bug 修复，向后兼容
- **Minor (0.x.0)**: 新增功能，向后兼容
- **Major (x.0.0)**: 破坏性改动，需要迁移

---

## [Unreleased] - 计划中的改动

### 计划新增
- [ ] ANS 子域名委托功能
- [ ] 跨链身份聚合
- [ ] 批量支付结算

### 计划改进
- [ ] 优化支付流程，减少交易步骤
- [ ] 增强错误处理和重试机制

---

## [0.1.0-alpha] - 2025-01-XX (预计)

### 🎉 新增功能

#### Wallet Extension
- **功能**: Agent 钱包集成
- **原因**: 需要 Agent 具备独立的链上身份和支付能力
- **影响**: 无，向后兼容标准 ANP
- **实现**:
  ```typescript
  // 新增 RPC 方法
  wallet.getAddress()
  wallet.signMessage(message)
  wallet.sendTransaction(to, value, data)
  ```
- **文档**: [anp-x-specification.md](rag://rag_source_0#wallet-extension)

#### x402 Micropayment Extension
- **功能**: Agent 间微支付协议
- **原因**: 需要 Agent 服务调用的经济激励机制
- **影响**: 可选扩展，不影响不支持支付的 Agent
- **流程**:
  1. RPC 请求包含 `payment` 字段
  2. 接收方验证金额
  3. 调用方执行链上转账
  4. 接收方验证后执行服务
- **错误码**: `-32402` (Payment Required)
- **文档**: [anp-x-specification.md](rag://rag_source_0#x402-micropayment-extension)

#### 能力协商机制
- **功能**: `getCapabilities` RPC 方法
- **原因**: Agent 需要声明支持的扩展能力
- **响应格式**:
  ```json
  {
    "anp": "1.0",
    "anp-x": "0.1.0",
    "extensions": ["wallet", "payment"]
  }
  ```
- **文档**: [anp-x-specification.md](rag://rag_source_0#能力协商机制)

### 🔧 改进

#### Agent Description 扩展
- **改动**: 增加 `walletInfo` 字段
- **原因**: 需要在 Agent 描述中暴露钱包地址
- **向后兼容**: 是（可选字段）
- **示例**:
  ```json
  {
    "did": "did:wba:daogent.io:treasury",
    "walletInfo": {
      "address": "0x1234...5678",
      "networks": ["base-sepolia"],
      "supportedTokens": ["ETH", "USDC"]
    }
  }
  ```

### 📝 设计决策

#### 为什么选择 x402 而非原生支付层？
- **决策**: 当前采用 x402 扩展方式
- **原因**:
  1. 保持与标准 ANP 兼容
  2. 快速验证支付流程可行性
  3. 避免过早引入复杂的原生支付层
- **未来**: ANP3 将使用原生支付层
- **讨论**: [GitHub Issue #XX]

#### 为什么 DID 格式仍使用 did:wba？
- **决策**: 暂时保持 `did:wba` 格式
- **原因**:
  1. ANP-X 是扩展阶段，需兼容现有 ANP Agent
  2. ANS 域名解析功能尚未完成
- **未来**: ANP3 将使用 `did:anp3:base:0x...`
- **讨论**: [anp3-vision.md](rag://rag_source_1#did-30---区块链原生身份)

---

## [0.2.0] - 计划中

### 🎉 计划新增

#### ANS (Agent Name Service) Extension
- **功能**: 链上 Agent 域名解析
- **域名格式**: `treasury.daogent.base`
- **智能合约**: `ANP3NameService.sol`
- **预计时间**: Week 17-20
- **状态**: 🟡 设计中

#### On-Chain Activity Log Extension
- **功能**: Agent 活动链上记录
- **用途**: 审计、信誉计算、争议解决
- **智能合约**: `AgentActivityLog.sol`
- **预计时间**: Week 21-24
- **状态**: 🟡 设计中

### 🔧 计划改进

#### 多签钱包支持
- **问题**: 当前 `walletInfo` 不支持多签钱包
- **方案**: 增加 `type`, `threshold`, `owners` 字段
- **向后兼容**: 是
- **示例**:
  ```json
  {
    "walletInfo": {
      "address": "0x123",
      "type": "multisig",
      "threshold": 2,
      "owners": ["0x...", "0x..."]
    }
  }
  ```
- **状态**: 🟡 讨论中

---

## 未来版本 (ANP3)

### 破坏性改动计划

#### DID 格式变更
- **从**: `did:wba:daogent.io:treasury`
- **到**: `did:anp3:base:0x1234...5678`
- **原因**: 
  1. 直接使用链上地址，无需 DNS
  2. 支持跨链身份聚合
- **影响**: ⚠️ 所有 Agent 需要迁移
- **迁移工具**: 将提供自动迁移脚本
- **预计时间**: ANP3 v1.0.0
- **状态**: 🔴 未开始

#### 原生支付层替代 x402
- **从**: x402 扩展（需二次确认）
- **到**: 原生支付层（一步完成）
- **原因**:
  1. 简化支付流程
  2. 防止重放攻击
  3. 支持订阅模式
- **影响**: ⚠️ 需要更新所有使用支付的 Agent
- **迁移**: 提供兼容层，支持 6 个月过渡期
- **预计时间**: ANP3 v1.0.0
- **状态**: 🔴 未开始

---

## 废弃特性

暂无

---

## Bug 修复

暂无

---

## 安全公告

暂无

---

## 迁移指南

### 从标准 ANP 迁移到 ANP-X

#### 步骤 1: 添加钱包扩展
```typescript
// 1. 生成 Agent 钱包
const wallet = ethers.Wallet.createRandom();

// 2. 更新 Agent Description
agentDescription.walletInfo = {
  address: wallet.address,
  networks: ["base-sepolia"],
  supportedTokens: ["ETH"]
};

// 3. 添加能力标识
agentDescription.capabilities.push("anp-x:wallet");
```

#### 步骤 2: 实现能力协商
```typescript
// 处理 getCapabilities 请求
case "getCapabilities":
  return {
    anp: "1.0",
    "anp-x": "0.1.0",
    extensions: ["wallet", "payment"]
  };
```

#### 步骤 3: 支持支付请求（可选）
```typescript
// 验证支付字段
if (request.payment) {
  const { amount, token, recipient } = request.payment;
  // 验证金额和 token
}
```

---

## 社区贡献

### 如何提交改动提案？

1. **Fork 项目** (未来开源后)
2. **创建分支**: `feature/my-improvement`
3. **编写 RFC**: 在 `docs/rfcs/` 目录下创建提案
4. **提交 PR**: 附上详细说明和测试结果
5. **社区讨论**: 至少 2 周讨论期
6. **核心团队评审**: 技术可行性分析
7. **合并或拒绝**: 附上理由

### RFC 模板

```markdown
# RFC-XXX: 提案标题

## 摘要
一句话说明提案内容

## 动机
为什么需要这个改动？

## 设计方案
详细技术设计

## 向后兼容性
是否破坏现有功能？

## 替代方案
考虑过的其他方案

## 未解决问题
需要进一步讨论的点
```

---

## 版本发布流程

### ANP-X 版本
1. **开发** → 2. **内部测试** → 3. **发布 Alpha** → 4. **收集反馈** → 5. **正式发布**

### ANP3 版本 (未来)
1. **RFC 提案** → 2. **社区投票** → 3. **开发** → 4. **测试网部署** → 5. **安全审计** → 6. **主网发布**

---

## 联系方式

- **项目维护者**: DAOgent Team
- **问题反馈**: [GitHub Issues]
- **讨论区**: [GitHub Discussions]
- **邮件**: contact@daogent.io (待定)

---

**最后更新**: 2025-01-01  
**下次审查**: 每个 Minor 版本发布后
