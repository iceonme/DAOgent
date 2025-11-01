
# ANP-X: Agent Network Protocol Extensions

## 概述

ANP-X 是 [Agent Network Protocol](https://github.com/agentnetworkprotocol/spec) 的扩展版本，为 Web3 场景增加钱包、域名、链上记账和经济激励能力。

**设计原则**：
- ✅ **向后兼容**: 完全兼容标准ANP 1.0
- ✅ **可选扩展**: 不破坏现有ANP Agent的互操作性
- ✅ **渐进增强**: 通过能力协商启用高级功能

**版本**: 0.1.0-alpha  
**基于**: ANP 1.0  
**未来**: 将演进为独立的 ANP3 协议

---

## 📦 扩展能力清单

### 1. **Wallet Extension** (优先级: P0)
为Agent集成以太坊钱包能力

**能力标识**: `anp-x:wallet`

**Agent Description扩展**:
```json
{
  "did": "did:wba:daogent.io:treasury",
  "capabilities": [
    "anp-x:wallet",
    "anp-x:wallet:eth",
    "anp-x:wallet:base"
  ],
  "walletInfo": {
    "address": "0x1234...5678",
    "networks": ["base-sepolia", "base"],
    "supportedTokens": ["ETH", "USDC"],
    "publicKey": "0xabcd...ef"
  }
}
```

**新增RPC方法**:
```json
{
  "method": "wallet.getAddress",
  "params": {},
  "returns": {
    "address": "string",
    "network": "string"
  }
}

{
  "method": "wallet.signMessage",
  "params": {
    "message": "string"
  },
  "returns": {
    "signature": "string"
  }
}

{
  "method": "wallet.sendTransaction",
  "params": {
    "to": "string",
    "value": "string",
    "data": "string (optional)"
  },
  "returns": {
    "txHash": "string"
  }
}
```

---

### 2. **x402 Micropayment Extension** (优先级: P1)
基于HTTP 402协议的Agent间微支付

**能力标识**: `anp-x:payment`

**RPC请求扩展**:
```json
{
  "jsonrpc": "2.0",
  "method": "some_method",
  "params": {...},
  "payment": {
    "amount": "0.001",
    "token": "ETH",
    "recipient": "0x1234...5678",
    "deadline": 1234567890
  }
}
```

**支付流程**:
1. 调用方在RPC请求中包含`payment`字段
2. 接收方验证支付金额是否满足服务价格
3. 接收方返回支付地址和签名要求
4. 调用方执行链上转账
5. 接收方验证交易后执行服务

**错误码**:
```json
{
  "code": -32402,
  "message": "Payment Required",
  "data": {
    "amount": "0.001 ETH",
    "recipient": "0x1234...5678",
    "deadline": 300 // seconds
  }
}
```

---

### 3. **ANS (Agent Name Service) Extension** (优先级: P2)
链上Agent域名解析系统

**能力标识**: `anp-x:ans`

**域名格式**:
```
<agent-name>.daogent.base
treasury.dao123.base
```

**DID映射**:
```
did:wba:treasury.daogent.base
↓ (链上解析)
{
  "address": "0x1234...5678",
  "serviceEndpoint": "https://daogent.io/rpc",
  "owner": "0xabcd...ef"
}
```

**新增RPC方法**:
```json
{
  "method": "ans.resolve",
  "params": {
    "name": "treasury.daogent.base"
  },
  "returns": {
    "did": "string",
    "endpoint": "string",
    "owner": "string"
  }
}

{
  "method": "ans.register",
  "params": {
    "name": "treasury.daogent.base",
    "endpoint": "string",
    "ownerPrivateKey": "string"
  },
  "returns": {
    "txHash": "string",
    "did": "string"
  }
}
```

---

### 4. **On-Chain Activity Log Extension** (优先级: P3)
Agent活动的链上记录

**能力标识**: `anp-x:activity-log`

**记录内容**:
- Agent调用记录（谁调用了谁）
- 服务费用（支付金额）
- 操作类型（转账/查询/部署等）
- 时间戳

**智能合约接口**:
```solidity
contract AgentActivityLog {
    struct Activity {
        string callerDID;
        string calleeDID;
        string method;
        uint256 cost;
        uint256 timestamp;
    }
    
    function logActivity(
        string callerDID,
        string calleeDID,
        string method,
        uint256 cost
    ) external;
    
    function getActivities(string agentDID) 
        external view returns (Activity[] memory);
}
```

**新增RPC方法**:
```json
{
  "method": "activity.log",
  "params": {
    "action": "transfer",
    "cost": "0.001",
    "metadata": {...}
  },
  "returns": {
    "txHash": "string"
  }
}

{
  "method": "activity.query",
  "params": {
    "agentDID": "did:wba:treasury.daogent.base",
    "fromTimestamp": 1234567890,
    "limit": 100
  },
  "returns": {
    "activities": [...]
  }
}
```

---

## 🔧 实现指南

### 能力协商机制

Agent通过`getCapabilities`方法声明支持的扩展：

```json
// 请求
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "getCapabilities"
}

// 响应
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "anp": "1.0",              // 标准ANP版本
    "anp-x": "0.1.0",          // ANP-X版本
    "extensions": [
      "anp-x:wallet",
      "anp-x:payment",
      "anp-x:ans"
    ],
    "wallet": {
      "address": "0x1234...5678",
      "networks": ["base-sepolia"]
    }
  }
}
```

### 降级策略

当对方Agent不支持ANP-X时，自动降级为标准ANP：
- 移除`payment`字段
- 使用标准DID而非ANS域名
- 不记录链上活动日志

---

## 🚀 演进计划

### Phase 1: ANP-X (当前)
- 扩展ANP 1.0
- 保持完全兼容
- 验证扩展可行性

### Phase 2: ANP3 (未来)
- 独立协议规范
- 自主知识产权
- 不受ANP限制

**关键区别**:
| 特性 | ANP-X | ANP3 |
|------|-------|------|
| 兼容性 | 向后兼容ANP 1.0 | 独立协议 |
| DID格式 | `did:wba:*` | `did:anp3:*` |
| 域名系统 | 可选扩展 | 内置核心 |
| 支付协议 | x402扩展 | 原生支持 |
| 智能合约 | 外部集成 | 协议一部分 |

---

## 📐 版本演进策略

### 语义化版本控制

ANP-X 遵循 [Semantic Versioning 2.0.0](https://semver.org/):

- **MAJOR (x.0.0)**: 破坏性改动，不向后兼容
- **MINOR (0.x.0)**: 新增功能，向后兼容
- **PATCH (0.0.x)**: Bug 修复，向后兼容

### 版本兼容性矩阵

| ANP-X 版本 | 兼容 ANP | 最低要求 | 推荐版本 |
|-----------|---------|---------|---------|
| 0.1.x     | 1.0     | 1.0.0   | 1.0.0+  |
| 0.2.x     | 1.0     | 1.0.0   | 1.0.0+  |
| 1.0.x     | 1.0+    | 1.0.0   | 1.1.0+  |

### 废弃流程 (Deprecation Policy)

当需要移除功能时：

1. **标记为 Deprecated** (至少保留 6 个月)
   - 在文档中标注 `@deprecated`
   - 运行时输出警告日志
   - 提供替代方案

2. **提供迁移工具**
   - 自动迁移脚本
   - 详细迁移文档
   - 示例代码

3. **社区通知**
   - 至少提前 3 个月公告
   - 在 Changelog 中明确说明
   - 通过邮件列表通知

4. **下个 Major 版本移除**
   - 彻底删除代码
   - 更新文档
   - 发布迁移完成报告

### 实验性功能

标记为 `experimental` 的功能：
- 🔬 可能随时变更
- 🔬 不保证向后兼容
- 🔬 不建议生产环境使用
- 🔬 欢迎反馈和贡献

示例标记：
```typescript
/**
 * @experimental
 * 此功能正在实验中，API 可能会变更
 */
interface ExperimentalFeature {
  // ...
}
```

### 版本支持周期

| 版本类型 | 支持时长 | 安全更新 |
|---------|---------|---------|
| Alpha   | 1 个月  | ❌      |
| Beta    | 3 个月  | ⚠️ 有限 |
| Stable  | 12 个月 | ✅      |
| LTS     | 24 个月 | ✅      |

### 变更日志

所有版本变更记录在 [protocol-change-log.md](./protocol-change-log.md)

---

## 📚 参考资料

- [ANP Specification](https://github.com/agentnetworkprotocol/spec)
- [DID-WBA](https://github.com/agentnetworkprotocol/did-wba)
- [HTTP 402 Payment Required](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/402)
- [ENS (Ethereum Name Service)](https://docs.ens.domains/)

---

**维护者**: DAOgent Team  
**许可证**: MIT (过渡期) → 自主协议 (ANP3阶段)
