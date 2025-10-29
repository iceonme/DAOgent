# DAOgent Design Guidelines

## Design Approach

**Selected Framework:** Design System Approach with Web3 Dashboard Patterns

Drawing inspiration from:
- **Linear**: Clean workflows, status-driven UI, subtle interactions
- **Safe (Gnosis Safe)**: Multi-sig UX patterns, security-focused design
- **Notion**: Flexible layouts, information hierarchy
- **Snapshot**: DAO governance clarity

**Core Principles:**
1. **Trust Through Transparency**: Every blockchain operation visible and verifiable
2. **Conversational-First**: Agent chat is the primary interaction method
3. **Status-Driven UI**: Real-time updates on multi-sig signatures, transactions, agent actions
4. **Progressive Disclosure**: Complex Web3 operations simplified through guided flows

---

## Typography System

**Font Families:**
- Primary: Inter (system UI, data tables, forms)
- Monospace: JetBrains Mono (wallet addresses, transaction hashes, code)

**Hierarchy:**
- **H1**: 2xl font-semibold (Dashboard titles: "DAO Dashboard", "Treasury")
- **H2**: xl font-semibold (Section headers: "Multi-sig Setup", "Recent Transactions")
- **H3**: lg font-medium (Card titles, subsections)
- **Body**: base font-normal (Primary content)
- **Caption**: sm font-normal (Metadata, timestamps, secondary info)
- **Mono**: sm font-mono (Addresses, hashes, amounts)

---

## Layout System

**Spacing Primitives:** Tailwind units 2, 4, 6, 8, 12, 16
- Component padding: p-4 to p-6
- Section spacing: space-y-6 to space-y-8
- Card gaps: gap-4
- Container margins: mx-4 to mx-8

**Grid System:**
- Dashboard: Two-column layout (sidebar + main content)
- Cards: Grid-based layouts for treasury items, transaction history
- Responsive: Stack to single column on mobile (lg:grid-cols-2)

---

## Core Layout Structure

### 1. Global Shell
**Persistent Elements:**
- **Left Sidebar** (fixed, w-64):
  - DAO logo/name at top
  - Navigation: Dashboard, Treasury, Proposals (future), Settings
  - Agent status indicator (online/processing)
  - Wallet connection status
  
- **Main Content Area**:
  - Page header with breadcrumbs
  - Content sections with cards
  
- **Floating Agent Chat**:
  - Bottom-right corner, expandable modal
  - Minimized state: circular button with agent avatar + notification badge
  - Expanded: 400px wide chat panel with conversation history

### 2. Dashboard Page
**Layout:**
- Hero metrics row: 3-column grid (Treasury Balance, Active Proposals, Members)
- Status cards: Multi-sig setup progress (if incomplete), Recent activity
- Quick actions: Trigger workflows via buttons that open agent chat with context

### 3. Treasury Page
**Layout:**
- Header: Total balance + network indicator
- Asset list: Table/card grid showing tokens/NFTs with balances
- Transaction history: Timeline view with status badges
- Multi-sig pending actions: Highlighted section requiring signatures

### 4. Multi-sig Workflow Pages
**Step-based Flow:**
- Progress indicator: Step 1/2/3 with visual completion states
- Action cards: Clear CTAs, explanatory text, agent assistance available
- Signature collection: Visual representation of required vs collected signatures
- Status timeline: Show who signed when, pending signers highlighted

---

## Component Library

### Navigation & Structure
- **Sidebar Nav Items**: Icon + label, active state with accent background
- **Breadcrumbs**: Show current location depth
- **Page Headers**: Title + optional action buttons (right-aligned)

### Data Display
- **Metric Cards**:
  - Large number display (2xl font-bold)
  - Label below (sm text-muted)
  - Optional trend indicator (↑ ↓ with color)
  
- **Transaction Cards**:
  - Timestamp + transaction type
  - Amount (large, monospace)
  - Address display (truncated with copy button)
  - Status badge (pending/confirmed/failed)
  
- **Multi-sig Signature Tracker**:
  - Avatar row showing signers
  - Checkmark overlays for completed signatures
  - Threshold indicator (e.g., "2 of 3 required")

### Interactive Elements
- **Wallet Address Display**:
  - Truncated format (0x1234...5678)
  - Copy icon on hover
  - Full address in tooltip
  
- **Status Badges**:
  - Pill-shaped, sm text
  - States: Pending (amber), Confirmed (green), Failed (red), Processing (blue)
  
- **Action Buttons**:
  - Primary: Solid background, rounded
  - Secondary: Outlined
  - Danger: For critical actions (red accent)

### Agent Chat Interface
- **Chat Window**:
  - Header: Agent name + status indicator
  - Message list: User messages (right-aligned), Agent responses (left-aligned)
  - Input field: Text area with send button
  - Action suggestions: Pill buttons for quick actions
  
- **Message Bubbles**:
  - User: Accent background, white text
  - Agent: Light background, dark text
  - System notifications: Bordered, italic text
  
- **Workflow Triggers**:
  - Inline cards within agent responses
  - Show workflow steps + "Start" button
  - Status updates as conversation continues

### Forms & Inputs
- **Text Inputs**: Border-based, focus states with accent
- **Dropdown Selects**: Custom styling matching overall aesthetic
- **Multi-step Forms**: Clear step indicators, validation states
- **Wallet Connect Button**: Prominent, shows connected address when active

---

## Notifications & Status Updates

**Agent Event System:**
- **Toast Notifications**: Bottom-left corner, auto-dismiss
  - Types: Success (green), Warning (amber), Error (red), Info (blue)
  - Include agent avatar icon
  
- **Real-time Updates**:
  - Transaction status changes
  - Multi-sig signature received
  - Agent task completion
  - Workflow step transitions
  
- **Badge Indicators**:
  - Sidebar nav items show pending action counts
  - Agent chat shows unread message count

---

## Visual Treatments

**Elevation & Depth:**
- Cards: Subtle shadow (shadow-sm), rounded corners (rounded-lg)
- Modals: Stronger shadow (shadow-xl), backdrop blur
- Agent chat: Floating appearance with shadow-lg

**Borders & Dividers:**
- Section dividers: 1px subtle lines
- Card borders: Optional, use for emphasis
- Input fields: 1px border, thicker on focus

**Iconography:**
- Use Heroicons throughout (outline style for nav, solid for status)
- Consistent 20px or 24px sizing
- Web3 specific: Wallet, blockchain, multi-sig custom icons

---

## Data Visualization

**Treasury Charts:**
- Asset allocation: Donut chart showing token distribution
- Transaction volume: Simple bar chart (monthly/weekly)
- Multi-sig activity: Timeline visualization

**Network Indicators:**
- Chain badge: Small pill showing current network (Ethereum, Polygon, etc.)
- Gas price indicator: Real-time, positioned near transaction actions

---

## Responsive Behavior

**Breakpoints:**
- Mobile (< 768px): Single column, sidebar collapses to drawer
- Tablet (768px - 1024px): Maintain two-column where space allows
- Desktop (> 1024px): Full layout with sidebar

**Agent Chat:**
- Mobile: Full-screen modal when expanded
- Desktop: 400px panel, can be dragged to resize

---

## Animation Guidelines

**Minimal, Purposeful Motion:**
- Page transitions: None (instant)
- Card hovers: Subtle lift (translate-y-1)
- Toast notifications: Slide-in from bottom
- Status changes: Brief pulse effect
- Loading states: Spinner or skeleton screens
- Agent typing: Animated dots indicator

**Avoid:**
- Auto-playing animations
- Parallax effects
- Complex scroll-based animations

---

## Accessibility & States

- Clear focus indicators on all interactive elements
- ARIA labels for icon-only buttons
- Sufficient contrast ratios (WCAG AA minimum)
- Keyboard navigation support throughout
- Loading states for async operations
- Error messages with recovery actions

---

## Images

**No hero images** - this is a dashboard/utility application.

**Supporting Visuals:**
- **Empty States**: Illustrative graphics when no data present (e.g., "No transactions yet")
- **Agent Avatar**: Friendly AI assistant icon/illustration for chat
- **Workflow Diagrams**: Visual representations of multi-sig setup flow
- **Icon Set**: Consistent crypto/Web3 iconography (wallets, chains, tokens)

All images should be functional, not decorative. Focus on clarity and information delivery.