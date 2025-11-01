
# ANP-3x: Web3 Extensions for Agent Network Protocol

## 概述

ANP-3x 是 [Agent Network Protocol](https://github.com/agentnetworkprotocol/spec) 的 Web3 扩展版本，为区块链和去中心化场景增加钱包、域名、链上记账能力。

**设计原则**：
- ✅ **向后兼容**: 完全兼容标准ANP 1.0
- ✅ **可选扩展**: 不破坏现有ANP Agent的互操作性  
- ✅ **渐进增强**: 通过能力协商启用高级功能
- ✅ **Web3优先**: 专为区块链场景设计

**版本**: 0.1.0-alpha  
**基于**: ANP 1.0  
**未来**: 将演进为独立的 ANP3 协议

---

## 📦 扩展能力清单

### 1. **Wallet Extension** (优先级: P0) ✅ 已实现

为Agent集成以太坊/Base钱包能力

**能力标识**: `anp-3x:wallet`

**Agent Description扩展**:
```json
{
  "did": "did:wba:daogent.io:agent",
  "capabilities": [
    "wallet_creation",
    "multisig_management",
    "anp-3x:wallet",
    "anp-3x:wallet:eth",
    "anp-3x:wallet:base"
  ],
  "walletInfo": {
    "address": "0x1234...5678",
    "networks": ["base-sepolia", "base"],
    "supportedTokens": ["ETH", "USDC"]
  },
  "extensions": [
    "anp-3x:wallet",
    "anp-3x:wallet:eth",
    "anp-3x:wallet:base"
  ]
}
```

**新增RPC方法**:

#### `wallet.getAddress`
获取Agent的钱包地址

```json
// 请求
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "wallet.getAddress",
  "params": {}
}

// 响应
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "address": "0x1234...5678",
    "network": "base-sepolia"
  }
}
```

#### `wallet.signMessage`
使用Agent钱包签名消息

```json
// 请求
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "wallet.signMessage",
  "params": {
    "message": "Hello ANP-3x"
  }
}

// 响应
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "signature": "0xabcd..."
  }
}
```

#### `wallet.sendTransaction`
发送交易（预留接口，生产环境需完善）

```json
// 请求
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "wallet.sendTransaction",
  "params": {
    "to": "0x5678...90ab",
    "value": "1000000000000000000",
    "data": "0x"
  }
}

// 响应
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "txHash": "0xdef..."
  }
}
```

---

### 2. **ANS (Agent Name Service) Extension** (优先级: P1)

链上Agent域名解析系统

**能力标识**: `anp-3x:ans`

**域名格式**:
```
<agent-name>.daogent.base
treasury.dao123.base
multisig-signer.daogent.base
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

#### `ans.resolve`
解析域名到Agent信息

```json
{
  "method": "ans.resolve",
  "params": {
    "name": "treasury.daogent.base"
  },
  "returns": {
    "did": "did:wba:treasury.daogent.base",
    "endpoint": "https://daogent.io/rpc",
    "owner": "0xabcd...ef",
    "walletAddress": "0x1234...5678"
  }
}
```

#### `ans.register`
注册Agent域名

```json
{
  "method": "ans.register",
  "params": {
    "name": "treasury.daogent.base",
    "endpoint": "https://daogent.io/rpc"
  },
  "returns": {
    "txHash": "0xdef...",
    "did": "did:wba:treasury.daogent.base"
  }
}
```

---

### 3. **On-Chain Activity Log Extension** (优先级: P2)

Agent活动的链上记录

**能力标识**: `anp-3x:activity-log`

**记录内容**:
- Agent调用记录（谁调用了谁）
- 操作类型（转账/查询/部署等）
- 时间戳
- Gas费用

**智能合约接口**:
```solidity
contract AgentActivityLog {
    struct Activity {
        bytes32 callerDIDHash;   // DID hash (固定长度，节省Gas)
        bytes32 calleeDIDHash;
        bytes32 methodHash;
        uint256 timestamp;
    }
    
    function logActivity(
        bytes32 callerDIDHash,
        bytes32 calleeDIDHash,
        bytes32 methodHash
    ) external;
    
    function getActivities(bytes32 agentDIDHash, uint256 limit) 
        external view returns (Activity[] memory);
}
```

**新增RPC方法**:

#### `activity.log`
记录Agent活动到链上

```json
{
  "method": "activity.log",
  "params": {
    "action": "transfer",
    "metadata": {
      "amount": "0.001 ETH",
      "recipient": "0x..."
    }
  },
  "returns": {
    "txHash": "0xabc..."
  }
}
```

#### `activity.query`
查询Agent历史活动

```json
{
  "method": "activity.query",
  "params": {
    "agentDID": "did:wba:treasury.daogent.base",
    "fromTimestamp": 1234567890,
    "limit": 100
  },
  "returns": {
    "activities": [
      {
        "caller": "did:wba:user.agent",
        "callee": "did:wba:treasury.daogent.base",
        "method": "transfer",
        "timestamp": 1234567890
      }
    ]
  }
}
```

---

### 4. **Economic Layer Extension** (优先级: P2)

Agent创建和调用的支付/费用机制

**能力标识**: `anp-3x:economic`

**核心功能**:
- Agent注册费用（防止垃圾注册）
- RPC调用服务费（按需付费）
- Gas费分摊机制
- 订阅模式支持

**设计原则**:
- 基于Web3原生方式（非HTTP 402）
- 支持多种支付Token（ETH, USDC等）
- 链上可验证的支付记录
- 自动结算，无需人工干预

**智能合约接口** (概念设计):
```solidity
contract AgentPayment {
    struct PaymentRecord {
        address payer;
        address recipient;
        uint256 amount;
        address token;
        bytes32 serviceHash;
        uint256 timestamp;
    }
    
    // 注册Agent时支付
    function payForRegistration(
        string memory agentDID,
        address paymentToken
    ) external payable;
    
    // RPC调用时支付
    function payForService(
        address recipient,
        bytes32 serviceHash,
        address paymentToken,
        uint256 amount
    ) external payable;
    
    // 查询支付记录
    function getPaymentHistory(address agent) 
        external view returns (PaymentRecord[] memory);
}
```

**RPC集成方式**:

#### 方式1：预充值模式
```json
// 用户先充值到Agent服务账户
{
  "method": "economic.deposit",
  "params": {
    "amount": "1000000000000000000",  // 1 ETH
    "token": "0x0000...0000"          // ETH地址
  },
  "returns": {
    "txHash": "0xabc...",
    "balance": "1000000000000000000"
  }
}

// 后续RPC调用自动扣款
{
  "method": "wallet.getAddress",
  "params": {},
  "autoDeduct": true  // 自动从余额扣除服务费
}
```

#### 方式2：签名授权模式
```json
// 每次调用附带支付签名
{
  "jsonrpc": "2.0",
  "method": "ans.register",
  "params": {
    "name": "myagent.base"
  },
  "payment": {
    "amount": "10000000000000000",   // 0.01 ETH
    "token": "0x0000...0000",
    "signature": "0xdef...",          // EIP-712签名
    "deadline": 1735689600
  }
}
```

**费用标准** (示例):
- Agent注册: 0.01 ETH
- `wallet.getAddress`: 免费
- `wallet.signMessage`: 0.0001 ETH
- `ans.register`: 0.01 ETH
- `activity.log`: Gas费用

**未来扩展**:
- Agent间自动结算
- 基于信誉的动态定价
- 批量支付优化
- 跨链支付支持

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

// 响应 (ANP-3x enhanced)
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "anp": "1.0",              // 标准ANP版本
    "anp-3x": "0.1.0",         // ANP-3x版本
    "extensions": [
      "anp-3x:wallet",
      "anp-3x:wallet:eth",
      "anp-3x:wallet:base"
    ],
    "wallet": {
      "address": "0x1234...5678",
      "networks": ["base-sepolia", "base"]
    }
  }
}
```

### 降级策略

当对方Agent不支持ANP-3x时，自动降级为标准ANP：
- 忽略`walletInfo`和`extensions`字段
- 使用标准DID而非ANS域名
- 不记录链上活动日志
- 继续使用传统Web2方式通信

### 实现示例 (TypeScript)

```typescript
import { walletExtension, capabilitiesManager } from './anp-3x';

// 1. 获取钱包信息
const walletInfo = await walletExtension.getWalletInfo();
console.log(walletInfo.address); // "0x..."

// 2. 能力协商
const capabilities = await capabilitiesManager.handleGetCapabilities(walletInfo);
console.log(capabilities.extensions); // ["anp-3x:wallet", ...]

// 3. 签名消息
const { signature } = await walletExtension.handleSignMessage({
  message: "Hello ANP-3x"
});
```

---

## 🚀 演进计划

### Phase 1: ANP-3x (当前 - 6个月)
- ✅ 钱包扩展 (已实现)
- ⏳ ANS域名系统 (开发中)
- ⏳ 链上记账 (规划中)
- 验证扩展可行性
- 保持完全兼容ANP 1.0

### Phase 2: ANP3 (6-12个月)
- 独立协议规范
- 自主知识产权
- 不受ANP限制
- 原生支付层

**关键区别**:
| 特性 | ANP-3x | ANP3 |
|------|--------|------|
| 兼容性 | 向后兼容ANP 1.0 | 独立协议 |
| DID格式 | `did:wba:*` | `did:anp3:*` |
| 域名系统 | 可选扩展 | 内置核心 |
| 支付协议 | Web3原生方式 | 协议内置支付层 |
| 智能合约 | 外部集成 | 协议一部分 |

---

## 🔒 安全考虑

虽然当前是测试网阶段，但需要注意：

1. **私钥管理**: Agent私钥应存储在安全的密钥管理服务中
2. **签名验证**: 所有链上操作都应验证签名
3. **Gas限制**: 防止无限Gas攻击
4. **重放攻击**: 未来需要添加nonce机制

---

## 📚 参考资料

- [ANP Specification](https://github.com/agentnetworkprotocol/spec)
- [DID-WBA](https://github.com/agentnetworkprotocol/did-wba)
- [ENS (Ethereum Name Service)](https://docs.ens.domains/)
- [EIP-712: Typed Structured Data Hashing](https://eips.ethereum.org/EIPS/eip-712)

---

**维护者**: DAOgent Team  
**许可证**: MIT (过渡期) → 自主协议 (ANP3阶段)  
**最后更新**: 2025-01-01
