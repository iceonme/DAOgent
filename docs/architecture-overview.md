# DAOgent 项目架构总览

> 版本: 1.0  
> 日期: 2025-01-01  
> 目标受众: 技术团队、投资者、合作伙伴

---

## 🎯 项目简介

**DAOgent** 是一个基于 **ANP (Agent Network Protocol)** 的 AI 驱动 DAO 管理平台,通过自然语言交互实现:
- 🤖 AI Agent 协助 DAO 运营
- 💰 Safe 多签钱包管理
- 🪙 ERC20 代币部署
- 📊 链上财务管理
- 🔐 分布式签名工作流

**核心特色**:
- ✅ 自然语言操作 DAO
- ✅ 遵循 ANP 1.0 + ANP-3x Web3 扩展
- ✅ 基于 Base Sepolia 测试网
- ✅ Agent 钱包独立管理
- ✅ 实时 WebSocket 事件推送

---

## 🏗️ 系统架构图

### 1. 总体架构 (Current State)

```
┌─────────────────────────────────────────────────────────────────┐
│                         用户层 (User Layer)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │  Web 客户端   │  │ MetaMask钱包  │  │  Telegram    │           │
│  │  (React SPA) │  │  (用户签名)   │  │  (未来)      │           │
│  └──────┬───────┘  └──────┬───────┘  └──────────────┘           │
│         │                 │                                      │
└─────────┼─────────────────┼──────────────────────────────────────┘
          │                 │
          │ HTTP/WS         │ eth_sendTransaction
          │                 │
┌─────────▼─────────────────▼──────────────────────────────────────┐
│                   应用层 (Application Layer)                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Express.js Server (Node.js)                 │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │          REST API + WebSocket Server              │  │   │
│  │  │  /api/dao/*  /api/chat/*  /api/multisig/*         │  │   │
│  │  │  /ws (WebSocket)  /rpc (ANP JSON-RPC)             │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  │                                                           │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │              Coordinator Agent (ANP-3x)               │  │   │
│  │  │  DID: did:wba:marsdao.base:coordinator             │  │   │
│  │  │  Wallet: 0x14e8...5eB8 (独立钱包)                  │  │   │
│  │  │  - BaseAgent 继承                                  │  │   │
│  │  │  - WalletExtension (ANP-3x)                        │  │   │
│  │  │  - CapabilitiesManager                             │  │   │
│  │  │  - 自然语言处理 (OpenAI GPT)                       │  │   │
│  │  │  - Tool Registry 调用                              │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  │                                                           │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │              Tool Registry (工具注册表)             │  │   │
│  │  │  - create_agent_wallet                             │  │   │
│  │  │  - fund_agent_wallet                               │  │   │
│  │  │  - deploy_safe                                     │  │   │
│  │  │  - deploy_token                                    │  │   │
│  │  │  - check_balance                                   │  │   │
│  │  │  - transfer_funds                                  │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
└───────────────────────────┬──────────────────────────────────────┘
                            │
                            │ ethers.js
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│                   区块链层 (Blockchain Layer)                     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Base Sepolia Testnet (Chain ID: 84532)      │   │
│  │  ┌────────────────┐  ┌────────────────┐  ┌────────────┐  │   │
│  │  │ Safe 多签钱包   │  │ ERC20 代币合约  │  │ EOA 钱包   │  │   │
│  │  │ (Gnosis Safe)  │  │ (DAO Token)    │  │ (Agent)    │  │   │
│  │  └────────────────┘  └────────────────┘  └────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
                            │
                            │ JSON-RPC
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│                   数据层 (Data Layer)                             │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐     │
│  │  PostgreSQL    │  │  Chain 链上数据 │  │  IPFS (未来)    │     │
│  │  (Drizzle ORM) │  │  (Immutable)   │  │  (Metadata)    │     │
│  │  - daos        │  │  - Transactions│  └────────────────┘     │
│  │  - chat_msgs   │  │  - Events      │                         │
│  │  - events      │  │  - Balances    │                         │
│  │  - multisig_tx │  └────────────────┘                         │
│  │  - signatures  │                                              │
│  └────────────────┘                                              │
└──────────────────────────────────────────────────────────────────┘
```

---

### 2. ANP-3x 协议栈

```
┌─────────────────────────────────────────────────────────────────┐
│                    ANP-3x Protocol Stack                         │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐     │
│  │  Layer 4: Economic Layer (未来)                        │     │
│  │  - Agent 注册费用                                       │     │
│  │  - RPC 调用计费                                         │     │
│  │  - $ANP3 代币经济                                       │     │
│  └────────────────────────────────────────────────────────┘     │
│                            ▲                                     │
│  ┌────────────────────────────────────────────────────────┐     │
│  │  Layer 3: Activity Log Extension (规划中)              │     │
│  │  - 链上活动记录                                         │     │
│  │  - Agent 调用审计                                       │     │
│  │  - 信誉分数计算                                         │     │
│  └────────────────────────────────────────────────────────┘     │
│                            ▲                                     │
│  ┌────────────────────────────────────────────────────────┐     │
│  │  Layer 2: ANS (Agent Name Service) (规划中)            │     │
│  │  - did:anp3:base:0x... → treasury.daogent.base         │     │
│  │  - 链上域名注册                                         │     │
│  │  - 跨链域名解析                                         │     │
│  └────────────────────────────────────────────────────────┘     │
│                            ▲                                     │
│  ┌────────────────────────────────────────────────────────┐     │
│  │  Layer 1: Wallet Extension ✅ 已实现                    │     │
│  │  - wallet.getAddress()                                 │     │
│  │  - wallet.signMessage()                                │     │
│  │  - wallet.sendTransaction()                            │     │
│  │  - 能力协商 (getCapabilities)                           │     │
│  └────────────────────────────────────────────────────────┘     │
│                            ▲                                     │
│  ┌────────────────────────────────────────────────────────┐     │
│  │  Layer 0: ANP 1.0 Core                                 │     │
│  │  - DID-WBA 身份系统                                     │     │
│  │  - JSON-RPC 2.0 协议                                   │     │
│  │  - Agent Discovery (.well-known/agent-descriptions)   │     │
│  │  - Agent Description Document (/ad.json)              │     │
│  └────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────┘
```

---

### 3. 数据流图 (DAO 初始化流程)

```
┌─────────┐
│  用户    │
└────┬────┘
     │ 1. "请创建 Agent 钱包"
     ▼
┌─────────────────┐
│  Web 客户端     │
│  (React)        │
└────┬────────────┘
     │ 2. POST /api/chat/message
     ▼
┌─────────────────────────────────────┐
│  Coordinator Agent                  │
│  (自然语言理解)                      │
└────┬────────────────────────────────┘
     │ 3. 识别意图 → 调用工具
     ▼
┌─────────────────────────────────────┐
│  Tool Registry                      │
│  - create_agent_wallet              │
└────┬────────────────────────────────┘
     │ 4. 生成 HD 钱包
     ▼
┌─────────────────────────────────────┐
│  BaseAgent                          │
│  - 生成私钥                          │
│  - 派生地址: 0x14e8...5eB8           │
└────┬────────────────────────────────┘
     │ 5. 保存到 DAO 记录
     ▼
┌─────────────────────────────────────┐
│  PostgreSQL                         │
│  UPDATE daos SET                    │
│    agentWalletAddress = '0x14e8..'  │
└────┬────────────────────────────────┘
     │ 6. 返回结果
     ▼
┌─────────────────────────────────────┐
│  Agent Events                       │
│  - type: "workflow_updated"         │
│  - title: "Agent 钱包已分配"         │
└────┬────────────────────────────────┘
     │ 7. WebSocket 推送
     ▼
┌─────────────────┐
│  Web 客户端     │ → UI 显示钱包地址
└─────────────────┘
```

---

### 4. 签名工作流 (Signature Request Flow)

```
┌──────────┐                                    ┌──────────────┐
│ Agent    │                                    │  用户钱包     │
│ (发起)   │                                    │  (MetaMask)  │
└────┬─────┘                                    └──────────────┘
     │ 1. 需要用户签名 (转账/部署合约)
     ▼
┌─────────────────────────────────────┐
│  fund_agent_wallet Tool             │
│  - amount: "0.001 ETH"              │
│  - to: 0x14e8...5eB8 (Agent 钱包)   │
└────┬────────────────────────────────┘
     │ 2. 创建签名请求
     ▼
┌─────────────────────────────────────┐
│  Signature Utils                    │
│  - 生成短链接 slug: "kfYDbhTgGNrc"  │
│  - 生成 QR Code (data URL)          │
│  - 创建签名链接                      │
└────┬────────────────────────────────┘
     │ 3. 存储到数据库
     ▼
┌─────────────────────────────────────┐
│  signature_requests 表              │
│  - slug: "kfYDbhTgGNrc"             │
│  - signatureType: "admin"           │
│  - requiredSigner: 用户地址          │
│  - status: "pending"                │
└────┬────────────────────────────────┘
     │ 4. 返回签名链接和 QR 码
     ▼
┌─────────────────────────────────────┐
│  Agent Chat                         │
│  显示:                               │
│  - 签名链接 (可点击)                 │
│  - QR 码 (可扫描)                    │
└────┬────────────────────────────────┘
     │ 5. 用户点击链接或扫码
     ▼
┌─────────────────────────────────────┐
│  /sign/:slug 页面                   │
│  - 显示交易详情                      │
│  - "Sign Transaction" 按钮          │
└────┬────────────────────────────────┘
     │ 6. 用户点击签名
     ▼
┌─────────────────────────────────────┐
│  MetaMask                           │
│  - eth_sendTransaction              │
│  - 用户确认                          │
└────┬────────────────────────────────┘
     │ 7. 交易已发送
     ▼
┌─────────────────────────────────────┐
│  /sign/:slug 页面                   │
│  - 显示交易哈希                      │
│  - 通知后端: /api/signature-        │
│    requests/notify                  │
└────┬────────────────────────────────┘
     │ 8. 更新 DAO 状态
     ▼
┌─────────────────────────────────────┐
│  Storage                            │
│  - 更新 setupStep                   │
│  - 创建 Event                        │
└────┬────────────────────────────────┘
     │ 9. WebSocket 推送
     ▼
┌─────────────────────────────────────┐
│  Dashboard                          │
│  - 显示 "转账已完成" 事件            │
│  - 继续下一步流程                    │
└─────────────────────────────────────┘
```

---

## 📁 代码结构

### 目录树

```
daogent/
├── client/                    # 前端 React 应用
│   ├── src/
│   │   ├── components/        # UI 组件
│   │   │   ├── agent/         # Agent 聊天界面
│   │   │   ├── dao/           # DAO 设置向导
│   │   │   ├── wallet/        # 钱包连接
│   │   │   ├── signature/     # 签名卡片
│   │   │   └── ui/            # shadcn/ui 组件
│   │   ├── pages/             # 路由页面
│   │   │   ├── dashboard.tsx  # DAO 仪表盘
│   │   │   ├── treasury.tsx   # 财务管理
│   │   │   ├── sign.tsx       # 签名页面
│   │   │   └── settings.tsx   # 设置页面
│   │   ├── hooks/             # React Hooks
│   │   │   ├── use-websocket.ts
│   │   │   └── use-toast.ts
│   │   └── lib/               # 工具库
│   └── index.html
│
├── server/                    # 后端 Express 应用
│   ├── agents/                # Agent 实现
│   │   ├── base-agent.ts      # BaseAgent 基类
│   │   └── coordinator-agent.ts # Coordinator Agent
│   ├── lib/
│   │   ├── anp-3x/            # ANP-3x 扩展
│   │   │   ├── wallet-extension.ts
│   │   │   └── capabilities.ts
│   │   ├── agent-service.ts   # Agent 服务层
│   │   ├── agent-tools.ts     # 工具定义
│   │   ├── tool-registry.ts   # 工具注册表
│   │   ├── blockchain.ts      # 区块链交互
│   │   ├── signature-utils.ts # 签名工具
│   │   └── openai-client.ts   # OpenAI 集成
│   ├── routes.ts              # API 路由
│   ├── storage.ts             # 数据库层
│   └── index.ts               # 服务器入口
│
├── shared/
│   └── schema.ts              # TypeScript 类型定义
│
├── docs/                      # 文档
│   ├── anp-3x-specification.md
│   ├── development-roadmap.md
│   ├── did-ans-design-decisions.md
│   └── pending-decisions-index.md
│
└── package.json
```

---

## 🔧 技术栈

### 前端
- **框架**: React 18 + TypeScript
- **UI 库**: shadcn/ui (基于 Radix UI)
- **样式**: TailwindCSS
- **路由**: Wouter (轻量级 React 路由)
- **状态管理**: TanStack Query (React Query v5)
- **实时通信**: WebSocket (原生)
- **钱包集成**: ethers.js v6 + MetaMask

### 后端
- **运行时**: Node.js 20+
- **框架**: Express.js
- **语言**: TypeScript
- **AI 模型**: OpenAI GPT (Replit AI Integrations)
- **区块链**: ethers.js v6
- **Safe SDK**: @safe-global/protocol-kit
- **WebSocket**: ws (原生 WebSocket 服务器)
- **数据库**: PostgreSQL (Drizzle ORM)

### 区块链
- **网络**: Base Sepolia (测试网)
- **Chain ID**: 84532
- **RPC**: https://sepolia.base.org
- **合约**:
  - Safe (Gnosis Safe 多签)
  - ERC20 (OpenZeppelin 标准)

### 协议
- **ANP 1.0**: Agent Network Protocol (JSON-RPC 2.0)
- **ANP-3x**: Web3 扩展 (Wallet + ANS + Activity Log + Economic)
- **DID-WBA**: Decentralized Identifier for Web-Based Agents

---

## 🎨 核心功能

### 1. DAO 初始化 (3 步流程)

**Step 1: Agent 钱包创建**
- Agent 生成独立 HD 钱包
- 用户转账 0.001 ETH 到 Agent 钱包
- 使用签名请求 + QR 码工作流

**Step 2: Safe 多签钱包部署**
- Agent 生成独立 HD 钱包
- 用户转账 0.001 ETH 到 Agent 钱包
- 使用签名请求 + QR 码工作流

**Step 3: DAO 代币部署**
- Agent 部署 ERC20 合约
- 100% 供应量转移到 Safe 国库
- 代币符号、名称、总量可配置

### 2. 自然语言 Agent

**支持的对话**:
- "请创建 Agent 钱包"
- "部署一个 Safe 多签钱包"
- "查询国库余额"
- "转账 10 DAO 代币给 0x..."

**工作原理**:
1. OpenAI GPT 理解用户意图
2. 识别需要调用的工具 (Tool Calling)
3. 执行工具 (create_agent_wallet, deploy_safe 等)
4. 返回结构化结果给用户

### 3. 签名工作流

**Admin 签名** (单人授权):
- 用于 Agent 钱包充值
- 用户扫码或点击链接签名
- 无需多签,即时执行

**多签提案** (未来):
- 用于 Safe 国库转账
- 需要 2/3 签名人批准
- 实时跟踪签名进度

### 4. 实时事件系统

**WebSocket 推送**:
- `workflow_updated`: DAO 设置进度更新
- `transaction_created`: 多签交易创建
- `signature_received`: 签名已收集
- `token_deployed`: 代币部署成功
- `agent_message_complete`: Agent 响应完成

**前端订阅**:
```typescript
useWebSocket({
  daoId: "default-dao-id",
  onEvent: (event) => {
    // 根据 event.type 更新 UI
  }
});
```

---

## 🔐 安全设计

### Agent 钱包管理

**开发环境**:
- 环境变量 `COORDINATOR_AGENT_PRIVATE_KEY`
- 首次启动自动生成新钱包
- 控制台显示私钥,需手动添加到 Replit Secrets

**生产环境 (推荐)**:
- 使用 HSM (Hardware Security Module)
- AWS KMS / Google Cloud KMS
- 或链上加密存储 (TSS)

### 用户钱包

**MetaMask 集成**:
- 自动检测 (eth_accounts,无弹窗)
- 网络验证 (Base Sepolia)
- 自动切换链
- 签名验证 (EIP-712)

### Safe 多签

**配置**:
- 2/3 阈值 (可配置)
- 用户地址 + Agent 地址作为 owners
- 所有国库操作需要多签批准

---

## 📊 数据模型

### PostgreSQL 表

**daos**
```sql
- id (uuid, PK)
- name (text)
- agentWalletAddress (text)
- safeAddress (text)
- safeThreshold (int)
- safeOwners (jsonb)
- tokenAddress (text)
- tokenName, tokenSymbol, tokenTotalSupply
- setupStep (int, 0-3)
- isInitialized (bool)
```

**signature_requests**
```sql
- id (uuid, PK)
- slug (varchar, unique) -- 短链接标识
- daoId (varchar, FK)
- signatureType (text) -- "admin" | "multisig"
- title, description
- targetUrl (text) -- 完整签名链接
- qrCodeDataUrl (text) -- QR 码 data URL
- requiredSigner (text) -- 授权签名人地址
- status (text) -- "pending" | "signed" | "expired"
```

**chat_messages**
```sql
- id (uuid, PK)
- daoId (varchar, FK)
- role (text) -- "user" | "assistant"
- content (text)
- toolCalls (jsonb)
- createdAt (timestamp)
```

**agent_events**
```sql
- id (uuid, PK)
- daoId (varchar, FK)
- type (text) -- "workflow_updated" | "transaction_created"
- title, description
- data (jsonb)
- isRead (bool)
```

---

## 🚀 部署架构

### Replit Deployment

```
┌────────────────────────────────────────┐
│  Replit VM (Linux + Nix)               │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │  Node.js 20                      │  │
│  │  - Express Server (Port 5000)    │  │
│  │  - WebSocket Server (/ws)        │  │
│  │  - Vite Dev Server (开发模式)    │  │
│  └──────────────────────────────────┘  │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │  PostgreSQL                      │  │
│  │  (Replit Database)               │  │
│  └──────────────────────────────────┘  │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │  Replit Secrets                  │  │
│  │  - COORDINATOR_AGENT_PRIVATE_KEY │  │
│  │  - OPENAI_API_KEY                │  │
│  └──────────────────────────────────┘  │
└────────────────────────────────────────┘
         │
         │ Port Forwarding: 5000 → 80/443
         ▼
┌────────────────────────────────────────┐
│  Public URL                            │
│  https://<repl-id>.replit.dev          │
└────────────────────────────────────────┘
```

---

## 🔮 未来路线图

### Phase 1: 多 Agent 架构 (当前)
- ✅ BaseAgent 基类
- ✅ Coordinator Agent
- ⏳ Treasury Agent (规划中)
- ⏳ Safe Agent (规划中)
- ⏳ Governance Agent (规划中)

### Phase 2: ANP-3x 完整实现
- ✅ Wallet Extension (已完成)
- ⏳ ANS (Agent Name Service)
- ⏳ Activity Log (链上记账)
- ⏳ Economic Layer (支付协议)

### Phase 3: ANP3 独立协议
- ⏳ 协议规范文档
- ⏳ 智能合约开发
- ⏳ SDK 发布
- ⏳ 社区治理

### Phase 4: 生态建设
- ⏳ 第三方 Agent 接入
- ⏳ 跨链支持
- ⏳ DAO 治理代币
- ⏳ 去中心化 Agent 注册表

---

## 📞 联系方式

**项目维护**: DAOgent Core Team  
**协议文档**: [docs/](./docs/)  
**问题讨论**: [docs/pending-decisions-index.md](./pending-decisions-index.md)

---

## 📄 许可证

- **代码**: MIT License
- **ANP-3x 协议**: MIT (过渡期) → 自主协议 (ANP3 阶段)
- **文档**: CC BY-SA 4.0

---

**最后更新**: 2025-01-01  
**架构版本**: 1.0 (Current State)