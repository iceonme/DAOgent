# DAOgent - AI-Powered DAO Management Agent Network

## Overview
DAOgent is an Agent Network system for managing Decentralized Autonomous Organizations (DAOs) through natural language and ANP-3x protocol. Built on the Agent Network Protocol (ANP), it provides specialized Agents for treasury management, multisig operations, governance, and more.

**Deployment Model**: Self-deployment for single DAO (MarsDAO as incubation instance)  
**Architecture**: Multi-agent network with specialized Agents communicating via ANP-3x RPC  
**Use Case**: MarsDAO serves as Agent incubator - mature Agents can be extracted as independent services

## Architecture Strategy

### 🎯 Target Architecture (Agent Network Model)
```
MarsDAO Deployment Instance
│
├─ Coordinator Agent (MarsDAO-specific)
│   ├─ DID: did:wba:marsdao.base:coordinator
│   ├─ Wallet: 0xAAA...
│   ├─ RPC: /rpc/coordinator
│   └─ Role: Orchestrate DAO operations, coordinate sub-agents
│
├─ Treasury Agent (specialized, future-extractable)
│   ├─ DID: did:wba:marsdao.base:treasury
│   ├─ Wallet: 0xBBB...
│   ├─ RPC: /rpc/treasury
│   └─ Services: Balance queries, transfer proposals, financial analytics
│
├─ Safe Agent (specialized, future-extractable)
│   ├─ DID: did:wba:marsdao.base:safe
│   ├─ Wallet: 0xCCC...
│   ├─ RPC: /rpc/safe
│   └─ Services: Multisig creation, owner management, signature workflows
│
└─ Governance Agent (future)
    ├─ DID: did:wba:marsdao.base:governance
    ├─ Wallet: 0xDDD...
    ├─ RPC: /rpc/governance
    └─ Services: Proposal creation, voting, execution

Communication: ANP-3x RPC (local now, remote later)
Third-Party Access: Each Agent has public RPC endpoint
```

**Key Design Decisions**:
- ✅ **Single DAO Deployment**: One Replit instance serves MarsDAO only (not multi-tenant SaaS)
- ✅ **Specialized Agents**: Each Agent focuses on one domain (treasury, governance, Safe)
- ✅ **Agent Dual Purpose**: Internal collaboration + external third-party access
- ✅ **Incubation → Independence**: Agents developed here, extracted later as independent services
- ✅ **ANP-3x Foundation**: All Agents built on ANP-3x framework (wallet, RPC, DID)

### 🔄 Evolution Path

**Phase 1: Incubation (Current - 3 months)**
```
All Agents in single MarsDAO deployment
├─ Rapid iteration and validation
├─ Low operational cost
└─ MarsDAO as first real-world user
```

**Phase 2: Independence (3-6 months)**
```
MarsDAO keeps Coordinator Agent
Specialized Agents migrate to independent deployments:
├─ treasury.agents.base (serves multiple DAOs)
├─ safe.agents.base (general multisig service)
└─ governance.agents.base (governance-as-a-service)

MarsDAO Coordinator calls via ANP RPC:
  await rpcCall("did:wba:treasury.agents.base", "getBalance")
  await rpcCall("did:wba:safe.agents.base", "createMultisig")
```

**Benefits**:
- 🎯 **Separation of Concerns**: Each Agent has clear, focused responsibility
- 🔌 **Reusability**: Specialized Agents reusable across multiple DAOs
- 🌐 **Third-Party Integration**: External services (auditors, analytics) can call specific Agents
- 📦 **Future Standard**: Forms basis for "DAOgent Protocol" - standard for DAO management Agents
- 💰 **Economic Viability**: Independent Agents can charge fees (ANP-3x Economic Layer)

---

## System Architecture

### Frontend Stack
- **React** with TypeScript
- **Shadcn UI** components for consistent design
- **TailwindCSS** for styling
- **Wouter** for client-side routing
- **TanStack Query** for data fetching
- **Socket.io-client** for real-time WebSocket events

### Backend Stack
- **Express.js** server
- **OpenAI GPT-5** for natural language processing (via Replit AI Integrations)
- **Socket.io** for WebSocket event broadcasting
- **Safe{Core} SDK** for multisig wallet operations
- **ethers.js** for blockchain interactions
- **ANP SDK** for agent identity (DID-WBA) and protocol integration
- **ANP-3x extensions** for Web3 capabilities (wallet, ANS, activity log, economic layer)
- **In-memory storage** for DAO state, events, and workflows

### ANP-3x Framework (Protocol Extension)
ANP-3x extends the standard ANP protocol with four core Web3 extensions:
1. **Wallet Extension** - Ethereum/Base wallet capabilities (getAddress, signMessage, sendTransaction) ✅ Implemented
2. **ANS (Agent Name Service)** - On-chain agent domain resolution ⏳ Planned
3. **Activity Log** - On-chain activity recording for agent operations ⏳ Planned
4. **Economic Layer** - Payment/fee mechanisms for agent creation and RPC calls ⏳ Planned

These extensions are designed to be:
- ✅ Backward compatible with ANP 1.0
- ✅ Optional via capability negotiation
- ✅ Stateless for future npm package extraction
- ✅ Web3-native (no centralized dependencies)

**Implementation**:
- `server/lib/anp-3x/wallet-extension.ts` - Wallet capabilities
- `server/lib/anp-3x/capabilities.ts` - Capability negotiation
- `server/lib/anp-protocol.ts` - Extended ANP protocol handler
- RPC methods: `getCapabilities`, `wallet.getAddress`, `wallet.signMessage`

---

## Feature Specifications

### DAO Initialization Wizard (3-Step Flow)
- Step 1: Agent generates its own wallet address
- Step 2: Create Safe multisig wallet (2 users + Agent, threshold: 2)
- Step 3: Deploy DAO token and transfer 100% supply to Safe treasury
  - Agent deploys ERC20 token contract
  - Agent immediately transfers all tokens to Safe address
  - Safe owns 100% of token supply for proper DAO governance

### AI Agent Chat Interface
- Natural language interaction for all DAO operations
- Floating chat panel (bottom-right, expandable)
- Tool-based workflow system
- Real-time event notifications
- Multi-agent coordination (Coordinator → specialized Agents)

### Treasury Management
- Dashboard showing balance, assets, members
- Multi-sig transaction proposals via chat
- Signature collection interface (5-hour waiting period)
- Automatic Agent signing when threshold-1 reached
- **Future**: Delegated to Treasury Agent

### Event-Driven Architecture
- WebSocket-based real-time notifications
- Agent receives instant updates on:
  - Multisig proposals created
  - Signatures collected
  - Treasury balance changes
  - Transaction confirmations
  - Workflow state transitions

### Tool Registry System
All DAO operations implemented as callable tools:
- `create_agent_wallet` - Generate Agent's Ethereum wallet
- `create_safe_multisig` - Deploy Safe multisig contract
- `deploy_dao_token` - Deploy ERC20 token and transfer to Safe treasury
- `create_transfer_proposal` - Initiate multisig transfer with QR code
- `request_admin_signature` - Request single admin authorization with QR code
- `sign_transaction` - Sign pending multisig transaction
- `get_treasury_balance` - Query Safe treasury assets
- `get_dao_status` - Retrieve current DAO state

**Future**: Tools will be migrated to specialized Agent RPC methods

### ANP Protocol Integration
- DID-WBA decentralized identity for each Agent
- Agent description document (JSON-LD format) per Agent
- JSON-RPC interface for inter-agent communication
- Discoverable via `.well-known/agent-descriptions`
- Each Agent has independent RPC endpoint

### Multisig Signature Workflow
- Transaction proposals generate unique `/sign/:txId` links
- Links shareable with other Safe owners for async signing
- Each owner verifies transaction details before signing
- Signature progress tracked in real-time (X/Y signed)
- When threshold reached, Agent auto-signs to execute
- QR codes for mobile signing

### Two-Phase Step State Management
Ensures synchronization between Agent responses and UI updates:
- **Phase 1**: Tool execution sets `processingStep` field
- **Phase 2**: After Agent message completion, promotes to `setupStep`
- Prevents race conditions between Agent responses and UI updates

### Wallet Connection UX
- Auto-detection on page load using `eth_accounts` (no popup)
- Network validation and auto-switch to Base Sepolia
- Duplicate request prevention
- Comprehensive error handling
- Backend-only Agent wallet generation (Playwright-compatible)

---

## System Design Choices

### Safe-Owned Token Supply
Tokens deployed by Agent wallet then immediately transferred to Safe:
- Safe multisig owns 100% of token supply for proper DAO governance
- All token distributions require threshold signatures
- Prevents unilateral actions by Agent

### Distributed Signing
Transaction proposals generate unique links and QR codes:
- Allows Safe owners to sign asynchronously
- Mobile-friendly via QR code scanning

### Reusable Signature Request System
Unified backend for generating slugs, URLs, and QR codes:
- Supports both single-admin and multisig authorization flows
- `SignatureCard` component for consistent frontend display

### ANP-3x Stateless Design
Web3 extensions isolated in `server/lib/anp-3x/`:
- Designed for future extraction as independent npm package
- No dependencies on DAOgent-specific logic
- Reusable across any ANP-compatible Agent

### Agent Network Architecture
Each specialized Agent is designed for future independence:
- Stateless operation (no shared state between Agents)
- Standard ANP-3x RPC interface
- DID-based addressing (not hardcoded URLs)
- Can be extracted and deployed separately

---

## External Dependencies
- **OpenAI GPT-5** - AI model for natural language processing (via Replit AI Integrations)
- **Socket.io** - Real-time bidirectional communication
- **Safe{Core} SDK** - Multisig wallet operations
- **ethers.js** - Blockchain interactions
- **ANP SDK** - Agent identity (DID-WBA) and protocol integration
- **Node.js** - Runtime environment
- **React** - Frontend library
- **TypeScript** - Type safety
- **Express.js** - Backend framework
- **Wouter** - Client-side routing
- **TanStack Query** - Data fetching
- **Shadcn UI** - UI components
- **TailwindCSS** - CSS framework

---

## Recent Changes (November 2025)

### Architecture Refinement
**Decision**: Agent Network Model (not multi-tenant SaaS)
- MarsDAO gets a dedicated DAOgent instance (`marsDAOgent`)
- Multiple specialized Agents within one deployment
- Agents communicate via ANP-3x RPC
- Designed for future Agent extraction to independent services

### Naming Convention
- **ANP3xAgent**: Abstract base class for all ANP-3x compliant agents
- **DAOgent**: General-purpose DAO orchestration agent (extends ANP3xAgent)
- **marsDAOgent**: Singleton instance of DAOgent serving MarsDAO
- Future agents: TreasuryAgent, SafeAgent, GovernanceAgent (all extend ANP3xAgent)-deployment instance serving one DAO
- Multiple specialized Agents within one deployment
- Agents communicate via ANP-3x RPC
- Designed for future Agent extraction to independent services

### ANP-3x Web3 Extensions Implementation
**Implemented**:
- ✅ Created `server/lib/anp-3x/` modular architecture
- ✅ Wallet Extension: `wallet.getAddress`, `wallet.signMessage` RPC methods
- ✅ Capability Negotiation: `getCapabilities` returns ANP-3x version and extensions
- ✅ Extended Agent Description Document with `walletInfo` and `extensions` fields
- ✅ Backward compatibility with ANP 1.0 maintained
- ✅ Economic Layer specification added (4th extension)

**Documentation**:
- `docs/anp-3x-specification.md` - Protocol specification (4 extensions)
- `docs/anp3-vision.md` - Future ANP3 protocol vision
- `docs/development-roadmap.md` - Development timeline

### Naming Convention Update
- Renamed from "ANP-X" to "ANP-3x" for consistency
- Removed x402 micropayment references
- Adopted Web3-native payment approach (Economic Layer)

### Multi-Agent Architecture Migration (January 2025)
**Completed**: Major architectural refactoring from global wallet singleton to multi-agent network
- ✅ Created `ANP3xAgent` class (`server/agents/anp3x-agent.ts`) - foundation for all ANP-3x compliant agents
- ✅ Each agent now has isolated ANP-3x extension instances (wallet, capabilities)
- ✅ Created `DAOgent` class (`server/agents/daogent.ts`) - general-purpose DAO orchestration agent
- ✅ Migrated all routes and tools to use `marsDAOgent` (instance of DAOgent for MarsDAO)
- ✅ Removed global wallet singleton, achieved complete per-agent wallet isolation isolation
- ✅ System validated and architect-approved, production-ready

**Impact**: Foundation established for adding specialized agents (Treasury, Safe, Governance) with independent wallets and RPC endpoints

### Environment Variable Configuration
- Updated documentation for environment variable usage.
- Added `COORDINATOR_AGENT_PRIVATE_KEY` with a note about its deprecated naming.

**生产环境 (推荐)**:
- 使用 HSM (Hardware Security Module)
- AWS KMS / Google Cloud KMS
- 或链上加密存储 (TSS)

**环境变量**:
- `COORDINATOR_AGENT_PRIVATE_KEY` - DAOgent 私钥 (已废弃的命名,保留以兼容现有部署)