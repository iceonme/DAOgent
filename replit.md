# DAOgent - AI-Powered DAO Management System

## Overview
DAOgent is an AI-powered conversational DAO management system utilizing the Agent Network Protocol (ANP). It enables natural language interaction for managing Decentralized Autonomous Organizations (DAOs), including Safe multisig treasury management, token deployment, and autonomous agent operations via ANP-3x Web3 extensions. The project aims to provide an efficient, AI-driven platform for decentralized DAO governance, with MarsDAO serving as a real-world use case for development and testing.

## User Preferences
Not specified.

## System Architecture

### UI/UX Decisions
The frontend is built with React and TypeScript, leveraging Shadcn UI components and TailwindCSS for a modern design. Wouter handles client-side routing, and TanStack Query manages data fetching. Real-time interactions are facilitated by Socket.io-client. A floating chat panel provides a natural language interface for DAO operations, featuring tool-based workflows and real-time event notifications.

### Technical Implementations
**Backend Stack**:
- **Express.js** server
- **OpenAI GPT-5** for natural language processing (via Replit AI Integrations)
- **Socket.io** for WebSocket event broadcasting
- **Safe{Core} SDK** for multisig wallet operations
- **ethers.js** for blockchain interactions
- **ANP SDK** for agent identity (DID-WBA) and protocol integration
- **ANP-3x extensions** for Web3 capabilities
- **In-memory storage** for DAO state, events, and workflows

**ANP-3x Framework (Protocol Extension)**:
ANP-3x extends the standard ANP protocol with four core Web3 extensions:
1.  **Wallet Extension**: Ethereum/Base wallet capabilities (getAddress, signMessage, sendTransaction).
2.  **ANS (Agent Name Service)**: On-chain agent domain resolution (planned).
3.  **Activity Log**: On-chain activity recording for agent operations (planned).
4.  **Economic Layer**: Payment/fee mechanisms for agent creation and RPC calls (planned).
These extensions are designed to be backward compatible with ANP 1.0, optional via capability negotiation, stateless, and Web3-native.

**DAOgent Application (DAO Management Instance)**:
DAOgent functions as a specialized ANP-3x agent. It uses the ANP-3x wallet extension for blockchain operations, implements the ANP RPC protocol for inter-agent communication, and manages Safe multisig wallets, token deployment, and treasury operations. The target architecture involves each DAO having its own independent DAOgent instance, ensuring isolation and dedicated resource management.

### Feature Specifications
-   **DAO Initialization Wizard**: A 3-step flow for setting up a DAO, including agent wallet generation, Safe multisig wallet creation (2 users + Agent, threshold: 2), and deployment of an ERC20 token with 100% supply transferred to the Safe treasury.
-   **AI Agent Chat Interface**: Conversational interface with a floating chat panel, tool-based workflows, and real-time event notifications.
-   **Treasury Management**: Dashboard for viewing balances, assets, and members, with multi-sig transaction proposals initiated via chat, signature collection interface (with a 5-hour waiting period), and automatic Agent signing.
-   **Event-Driven Architecture**: WebSocket-based real-time notifications for multisig proposals, signatures collected, treasury balance changes, transaction confirmations, and workflow state transitions.
-   **Tool Registry System**: All DAO operations are implemented as callable tools (e.g., `create_agent_wallet`, `deploy_dao_token`, `create_transfer_proposal`).
-   **ANP Protocol Integration**: Utilizes DID-WBA for decentralized agent identity, JSON-LD for agent description, and JSON-RPC for inter-agent communication.
-   **Multisig Signature Workflow**: Implemented with shareable links and QR codes for distributed signing, allowing asynchronous signature collection and real-time progress tracking.
-   **Two-Phase Step State Management**: Ensures synchronization between Agent responses and UI updates by transitioning steps from `processingStep` to `setupStep` after Agent message completion, preventing race conditions.
-   **Wallet Connection UX**: Optimized flow with auto-detection, smart UI updates, one-click workflows, network validation (Base Sepolia), duplicate request prevention, and robust error handling.

### System Design Choices
-   **Safe-Owned Token Supply**: Tokens are deployed by the Agent's wallet and immediately transferred to the Safe multisig, ensuring 100% of the token supply is controlled by the DAO for proper governance.
-   **Distributed Signing**: Transaction proposals generate unique links and QR codes, allowing Safe owners to sign asynchronously.
-   **Reusable Signature Request System**: A unified backend system for generating slugs, URLs, and QR codes for both single-admin and multisig authorization flows, with a `SignatureCard` component for frontend display.
-   **ANP-3x Stateless Design**: Web3 extensions are isolated for future npm package extraction.

## External Dependencies
-   **OpenAI GPT-5**: AI model for natural language processing (via Replit AI Integrations)
-   **Socket.io**: For real-time bidirectional communication
-   **Safe{Core} SDK**: For interacting with Safe multisig wallets
-   **ethers.js**: For general blockchain interactions
-   **ANP SDK**: For agent identity (DID-WBA) and protocol integration
-   **Node.js**: Runtime environment
-   **React**: Frontend library
-   **TypeScript**: Superset of JavaScript
-   **Express.js**: Backend web application framework
-   **Wouter**: Client-side routing
-   **TanStack Query**: Data fetching library
-   **Shadcn UI**: UI component library
-   **TailwindCSS**: CSS framework