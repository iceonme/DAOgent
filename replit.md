# DAOgent - AI-Powered DAO Management Agent Network

## Overview
DAOgent is an Agent Network system for managing Decentralized Autonomous Organizations (DAOs) through natural language and ANP-3x protocol. It provides specialized Agents for treasury management, multisig operations, and governance. The project's vision is to incubate these Agents within a single DAO deployment (MarsDAO) and later extract them as independent, reusable services for the broader Web3 ecosystem, forming the basis for a "DAOgent Protocol."

## User Preferences
I prefer simple language in explanations. I want iterative development with clear, concise updates. Ask before making major changes to the architecture or core functionalities. I prefer detailed explanations for complex technical decisions. Do not make changes to the `docs` folder.

## System Architecture
DAOgent utilizes an Agent Network Model where specialized Agents (Coordinator, Treasury, Safe, Governance) communicate via ANP-3x RPC. The architecture is designed for single-DAO deployment initially (MarsDAO) with a clear evolution path for Agents to become independent, reusable services.

### Core Design Decisions:
- **Single DAO Deployment**: Dedicated instance for MarsDAO, not multi-tenant.
- **Specialized Agents**: Each Agent has a focused responsibility (e.g., treasury, Safe).
- **Agent Dual Purpose**: Internal collaboration and external third-party access.
- **Incubation to Independence**: Agents developed within DAOgent can be extracted as independent services.
- **ANP-3x Foundation**: All Agents are built on the ANP-3x framework, incorporating Web3 capabilities.

### Frontend Stack:
- **React** with TypeScript
- **Shadcn UI** for consistent design
- **TailwindCSS** for styling
- **Wouter** for client-side routing
- **TanStack Query** for data fetching
- **Socket.io-client** for real-time WebSocket events

### Backend Stack:
- **Express.js** server
- **OpenAI GPT-5** for natural language processing
- **Socket.io** for WebSocket event broadcasting
- **Safe{Core} SDK** for multisig wallet operations
- **ethers.js** for blockchain interactions
- **ANP SDK** for agent identity (DID-WBA) and protocol integration
- **ANP-3x extensions** for Web3 capabilities (wallet, ANS, activity log, economic layer)
- **PostgreSQL** with Drizzle ORM for data persistence

### ANP-3x Framework:
ANP-3x extends the standard ANP protocol with four core Web3 extensions:
1.  **Wallet Extension**: Ethereum/Base wallet capabilities.
2.  **ANS (Agent Name Service)**: On-chain agent domain resolution (Planned).
3.  **Activity Log**: On-chain activity recording (Planned).
4.  **Economic Layer**: Payment/fee mechanisms (Planned).

These extensions are designed to be backward compatible, optional, stateless, and Web3-native.

### Feature Specifications:
- **DAO Initialization Wizard**: A 3-step flow for agent wallet generation, Safe multisig creation, and DAO token deployment/transfer to Safe.
- **AI Agent Chat Interface**: Natural language interaction for DAO operations, featuring a floating chat panel, tool-based workflows, and real-time notifications.
- **Treasury Management**: Dashboard for balances/assets, multi-sig transaction proposals via chat, and signature collection.
- **Event-Driven Architecture**: WebSocket-based real-time notifications for agent updates.
- **Tool Registry System**: All DAO operations are implemented as callable tools (e.g., `create_safe_multisig`, `deploy_dao_token`).
- **ANP Protocol Integration**: DID-WBA for agent identity, JSON-RPC for inter-agent communication, and discoverable agent descriptions.
- **Multisig Signature Workflow**: Transaction proposals generate unique shareable links with QR codes for asynchronous signing by Safe owners, with real-time progress tracking.
- **Two-Phase Step State Management**: Ensures synchronization between Agent responses and UI updates to prevent race conditions.
- **Wallet Connection UX**: Auto-detection, network validation (Base Sepolia), duplicate request prevention, and backend-only Agent wallet generation.

### System Design Choices:
- **Safe-Owned Token Supply**: Ensures DAO governance by transferring 100% of deployed tokens to the Safe multisig.
- **Distributed Signing**: Unique links and QR codes enable asynchronous and mobile-friendly signing.
- **Reusable Signature Request System**: Unified backend for various authorization flows and consistent frontend display.
- **ANP-3x Stateless Design**: Web3 extensions are modular and designed for future extraction as independent npm packages.
- **Agent Network Architecture**: Each specialized Agent is designed for future independence, with stateless operation, standard ANP-3x RPC, and DID-based addressing.

## External Dependencies
- **OpenAI GPT-5**: AI model for natural language processing.
- **Socket.io**: Real-time bidirectional communication.
- **Safe{Core} SDK**: Multisig wallet operations.
- **ethers.js**: Blockchain interactions.
- **ANP SDK**: Agent identity and protocol integration.
- **Node.js**: Runtime environment.
- **React**: Frontend library.
- **TypeScript**: Type safety.
- **Express.js**: Backend framework.
- **Wouter**: Client-side routing.
- **TanStack Query**: Data fetching.
- **Shadcn UI**: UI components.
- **TailwindCSS**: CSS framework.
- **PostgreSQL**: Database for data persistence.
- **Drizzle ORM**: Object-relational mapper for PostgreSQL.