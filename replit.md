# DAOgent - AI-Powered DAO Management System

## Overview
DAOgent is a conversational DAO management system powered by AI Agent based on the Agent Network Protocol (ANP). It enables users to manage DAOs through natural language, featuring Safe multisig treasury management, token deployment, and autonomous agent operations with x402 micropayments.

## Architecture

### Frontend
- **React** with TypeScript
- **Shadcn UI** components for consistent design
- **TailwindCSS** for styling
- **Wouter** for client-side routing
- **TanStack Query** for data fetching
- **Socket.io-client** for real-time WebSocket events

### Backend
- **Express.js** server
- **OpenAI GPT-5** via Replit AI Integrations (no API key required, charges billed to credits)
- **Socket.io** for WebSocket event broadcasting
- **Safe{Core} SDK** for multisig wallet operations
- **ethers.js** for blockchain interactions
- **ANP SDK** integration for agent identity (DID-WBA)
- **x402 protocol** for agent micropayments
- **In-memory storage** for DAO state, events, and workflows

## Key Features

### 1. DAO Initialization Wizard (3-Step Flow)
- Step 1: Agent generates its own wallet address
- Step 2: Create Safe multisig wallet (2 users + Agent, threshold: 2)
- Step 3: Deploy DAO token and transfer 100% supply to Safe treasury
  - Agent deploys ERC20 token contract
  - Agent immediately transfers all tokens to Safe address
  - Safe owns 100% of token supply for proper DAO governance
  - All token distributions require multisig approval

### 2. AI Agent Chat Interface
- Natural language interaction for all DAO operations
- Floating chat panel (bottom-right, expandable)
- Tool-based workflow system
- Real-time event notifications

### 3. Treasury Management
- Dashboard showing balance, assets, members
- Multi-sig transaction proposals via chat
- Signature collection interface (5-hour waiting period)
- Automatic Agent signing when threshold-1 reached

### 4. Event-Driven Architecture
- WebSocket-based real-time notifications
- Agent receives instant updates on:
  - Multisig proposals created
  - Signatures collected
  - Treasury balance changes
  - Transaction confirmations
  - Workflow state transitions

### 5. Tool Registry System
All DAO operations implemented as callable tools:
- `create_agent_wallet` - Generate Agent's Ethereum wallet
- `create_safe_multisig` - Deploy Safe multisig contract
- `deploy_dao_token` - Deploy ERC20 token and transfer to Safe treasury
- `create_transfer_proposal` - Initiate multisig transfer with QR code
- `request_admin_signature` - Request single admin authorization with QR code
- `sign_transaction` - Sign pending multisig transaction
- `get_treasury_balance` - Query Safe treasury assets
- `get_dao_status` - Retrieve current DAO state

### 6. ANP Protocol Integration
- DID-WBA decentralized identity for Agent
- Agent description document (JSON-LD format)
- JSON-RPC interface for inter-agent communication
- Discoverable via `.well-known/agent-descriptions`

### 7. x402 Micropayments
- Agent autonomous payment capability
- HTTP 402 "Payment Required" protocol
- Blockchain-based micropayments for operational expenses
- No accounts/subscriptions required

## API Endpoints

### DAO Management
- `POST /api/dao/initialize` - Start DAO initialization
- `GET /api/dao/:id` - Get DAO details
- `POST /api/dao/:id/setup-step` - Complete setup step

### Multisig Operations
- `POST /api/multisig/propose` - Create transaction proposal
- `POST /api/multisig/:txId/sign` - Sign transaction
- `GET /api/multisig/:txId` - Get transaction details
- `GET /api/multisig/pending` - List pending transactions

### Agent Chat
- `POST /api/chat/message` - Send message to Agent
- `GET /api/chat/history/:daoId` - Get conversation history
- WebSocket `/ws` - Real-time events and messages

### Treasury
- `GET /api/treasury/:safeAddress/balance` - Get treasury assets
- `GET /api/treasury/:safeAddress/transactions` - Transaction history

### Signature Requests
- `POST /api/signature-requests` - Create signature request
- `GET /api/signature-requests/:id` - Get signature request details
- `GET /api/signature-requests/slug/:slug` - Get signature request by slug

### Tools
- `POST /api/tools/execute` - Execute Agent tool
- `GET /api/tools/list` - List available tools

### ANP Protocol
- `GET /.well-known/agent-descriptions` - Agent discovery
- `GET /ad.json` - Agent description document
- `POST /rpc` - JSON-RPC endpoint

## Environment Variables
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI API base URL (auto-set by Replit)
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (auto-set by Replit)
- `SESSION_SECRET` - Express session secret

## Tech Stack Versions
- Node.js 20
- React 18
- TypeScript 5
- Express.js
- OpenAI SDK (GPT-5 model)
- Safe{Core} SDK
- Socket.io 4
- ethers.js 6

## Development Notes

### Token Deployment Architecture (October 2025)
**Design Decision: Safe-Owned Token Supply**
- Tokens are deployed by Agent wallet then immediately transferred to Safe
- Safe multisig owns 100% of token supply for proper DAO governance
- All token distributions require threshold signatures (prevents unilateral actions)
- Rationale: Safe cannot deploy contracts directly (no CREATE opcode), so Agent deploys then transfers ownership
- Alternative considered: Agent keeps 50% - Rejected due to centralization risk

### Multisig Signature Workflow (October 2025)
**Distributed Signing via Shareable Links**
- Transaction proposals generate unique `/sign/:txId` links
- Links can be shared with other Safe owners for async signing
- Each owner verifies transaction details before signing
- Signature progress tracked in real-time (X/Y signed)
- When threshold reached, Agent auto-signs to execute
- UI shows: transaction details, signature status, wallet verification

### Two-Phase Step State Management (October 30, 2025)
**Critical Design: processingStep → setupStep Promotion**

Implemented two-phase state synchronization to prevent race conditions between Agent responses and UI updates:

**Phase 1: Tool Execution (processingStep)**
- When Agent tool executes, backend sets `processingStep` field in DAO
- Example: `create_agent_wallet` sets `processingStep = 1`
- WebSocket broadcasts `tool_executed` event
- Frontend displays step as "in_progress" (loading spinner)
- **Key**: Agent is still generating response text

**Phase 2: Message Completion (setupStep)**
- After Agent message fully saved to chat history
- `AgentService.promoteProcessingStep()` method called
- Reads `dao.processingStep` → copies to `setupStep` → clears `processingStep`
- WebSocket broadcasts state change
- Frontend displays step as "completed" (checkmark)

**Implementation Details**:
- Backend: `server/lib/agent-service.ts` line 172-201 (promoteProcessingStep method)
- Called in both streaming and non-streaming message paths
- Frontend: `client/src/pages/dashboard.tsx` line 48 (reads dao.processingStep)
- Status mapping in `getStepStatus()` function (line 648)

**Benefits**:
- No race conditions: Agent finishes speaking before UI shows completion
- User sees real-time progress: "processing" → "completed" transition
- Backend-managed state: no frontend state synchronization issues

### Signature Request System with QR Codes (October 30, 2025)
**Unified Signature Workflow Architecture**

Implemented reusable signature request system supporting both admin (single signer) and multisig (multiple signers) authorization flows:

**Backend Components**:
- **Signature Utilities** (`server/lib/signature-utils.ts`): Centralized functions for generating slugs, URLs, and QR codes
  - `generateSlug()`: Creates unique 12-character identifier using nanoid
  - `generateSignatureUrl(slug)`: Constructs full URL based on Replit domain
  - `generateQRCode(url)`: Generates QR code as data URL using qrcode npm package
  - `createExpirationDate(hours)`: Calculates expiration timestamp
- **Storage Layer**: CRUD operations for signatureRequest records in memory storage
- **Agent Tools**:
  - `request_admin_signature`: For single admin authorization (24-hour default expiry)
  - `create_transfer_proposal`: Refactored to use shared signature utilities, generates QR for multisig (5-hour expiry)
- **Metadata Propagation** (`server/lib/agent-service.ts`): Both streaming and non-streaming paths capture tool results containing `signatureLink`/`qrCode` and save to `message.metadata`

**Frontend Components**:
- **SignatureCard** (`client/src/components/signature/signature-card.tsx`):
  - Displays 192x192px QR code image
  - Copy link and open link buttons with toast feedback
  - Responsive card layout with proper spacing
  - Shows signature URL in monospace font
- **AgentChat Integration**: Detects `message.metadata.signatureLink` and renders SignatureCard inline
  - Dynamic title based on `toolName` (admin vs multisig)
  - Defensive check ensures signatureLink exists before rendering

**User Flow**:
1. User requests signature via natural language
2. Agent calls appropriate tool (admin or multisig)
3. Tool generates unique slug/URL/QR code and stores signatureRequest
4. Agent service captures metadata and saves to chat message
5. Frontend displays interactive QR code card in chat
6. User scans QR or clicks link to sign on dedicated page

**Benefits**:
- Zero code duplication: Both admin and multisig share signature utilities
- Enhanced UX: QR codes enable mobile signing without manual link copying
- Consistent data model: Single signatureRequest schema with type discrimination
- Frontend-ready: Metadata pipeline ensures chat UI has all display data

### Wallet Connection UX (October 2025)
Optimized wallet connection flow for seamless user experience:
- **Auto-detection on page load**: Silent check using `eth_accounts` (no MetaMask popup)
  - 20-second timeout protection to prevent UI hanging on slow/unavailable RPCs
  - Cleanup function ensures no state leaks on component unmount
  - Cancellation checks prevent stale updates after timeout
- **Smart UI updates**: Header displays wallet address/balance when connected, or "Connect Wallet" button when not
- **Dynamic step descriptions**: Setup wizard step 1 shows admin wallet status
- **One-click workflow**: Connect → Send request → Auto-update → Next step
- **Network validation**: Auto-switch to Base Sepolia (chainId: 84532) with user-friendly warnings
  - Balance automatically refreshed after network switch (wallet_switchEthereumChain)
  - Balance updated after adding new network (wallet_addEthereumChain)
  - Network verification ensures correct chain after switch
- **Duplicate request prevention**: Guards against MetaMask -32002 errors using `isConnecting` state
- **Robust timeout protection**:
  - Auto-detection: 20-second timeout with detailed logging (allows time for slow RPC responses)
  - Manual connection: 60-second timeout with automatic state cleanup (accommodates network latency)
  - All error paths properly reset `isConnecting` to prevent permanent blocking
- **Comprehensive error handling**: 
  - User rejection (code 4001) - silent, no toast
  - Duplicate requests (code -32002) - friendly reminder
  - Network errors - specific user guidance
- **Backend-only operations**: Creating Agent wallet no longer requires user wallet connection (Playwright-compatible)

### WebSocket Event System
The application uses WebSocket for real-time bidirectional communication:
- Server broadcasts events to connected clients
- Agent receives notifications about state changes
- Clients get instant updates on transaction status

### Tool-Based Workflows
All DAO operations are structured as tools that:
- Can be invoked by Agent via natural language
- Are manageable through centralized tool registry
- Provide consistent interfaces for Agent and UI
- Enable easier debugging and workflow monitoring

### Multisig Workflow
1. User requests transfer via Agent chat
2. Agent creates multisig transaction proposal
3. System tracks signature collection
4. After 5-hour waiting period, if threshold-1 signatures collected
5. Agent automatically signs to complete transaction
6. Transaction executes on blockchain

## Future Enhancements
- Telegram bot interface
- Knowledge base management
- Proposal/voting system
- Member management with roles
- Multi-agent collaboration (treasury agent, governance agent)
- Advanced treasury analytics
- Batch transaction capabilities
