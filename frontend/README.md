# Kulu Demo - Digital Wallet Application

A mobile money wallet demo application for Guinea, built with React, TypeScript, and Formance Ledger.

## Overview

Kulu is a demo digital wallet application showcasing core financial operations powered by Formance's open-source ledger. The application demonstrates P2P transfers, merchant payments, and agent-based cash-in/cash-out operations with proper commission handling.

## Features

- **P2P Transfers**: Send money between users with 1% fee (minimum 500 GNF) to platform
- **Merchant Payments**: Pay merchants with 2.5% commission to platform
- **Cash-In**: Deposit cash through agents (0.5% commission: 70% platform, 30% agent)
- **Cash-Out**: Withdraw cash through agents (0.5% commission: 70% platform, 30% agent)
- **Real-time Balance Tracking**: View account balances updated in real-time
- **Transaction History**: View recent transactions and filter by account
- **Multi-user Support**: Switch between 4 demo users (Eric, Sid, Utkarsh, Farid)
- **Province-based Agents**: 8 agents covering all Guinea provinces

## Tech Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS 4
- **Ledger**: Formance Ledger v2.2.0 (Open Source)
- **Notifications**: react-hot-toast
- **Testing**: Playwright
- **API Client**: Axios

## Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Formance Stack running on `http://localhost`

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the Formance Stack (if not already running):
```bash
cd ../stack
docker compose up -d
```

## Running the Application

The application requires two servers to run:

1. **Development Server** (Frontend):
```bash
npm run dev
```
Runs on `http://localhost:5173`

2. **Reset API Server** (Backend):
```bash
npm run dev:server
```
Runs on `http://localhost:3001`

## Available Scripts

- `npm run dev` - Start Vite dev server
- `npm run dev:server` - Start reset API server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm test` - Run Playwright tests
- `npm run test:ui` - Run Playwright tests with UI
- `npm run test:headed` - Run Playwright tests in headed mode
- `npm run test:report` - Show Playwright test report

## Commission Structure

### P2P Transfers
- Fee: 1% (minimum 500 GNF)
- Distribution: 100% to `platform_fees`
- Deducted from: Sender's balance

### Merchant Payments
- Commission: 2.5%
- Distribution: 100% to `platform_commission`
- Deducted from: Customer's balance

### Cash-In/Cash-Out
- Commission: 0.5%
- Distribution: 70% to `platform_fees`, 30% to agent
- Deducted from: User's balance

## Account Structure

### Users
- `users:eric` - 500,000 GNF initial balance
- `users:sid` - 750,000 GNF initial balance
- `users:utkarsh` - 1,000,000 GNF initial balance
- `users:farid` - 800,000 GNF initial balance

### Merchants
- `merchants:topaz`
- `merchants:top_guinee`
- `merchants:diwalgui`

### Agents (8 provinces)
- `agents:conakry`
- `agents:kindia`
- `agents:boke` (Boké)
- `agents:labe` (Labé)
- `agents:mamou`
- `agents:faranah`
- `agents:kankan`
- `agents:nzerekore` (Nzérékoré)

### System Accounts
- `cash_pool` - 100,000,000 GNF (for cash-in/cash-out operations)
- `platform_fees` - Receives P2P and cash operation fees
- `platform_commission` - Receives merchant payment commissions

## Resetting the Ledger

The application includes a reset feature that:
1. Stops and removes all Docker containers
2. Deletes all transaction data
3. Recreates the ledger with initial balances

To reset:
1. Click the Settings button (⚙️ icon)
2. Click "Reset Ledger"
3. Confirm the action
4. Wait ~15 seconds for the process to complete

## Technical Notes

### Unicode Normalization
Province names with accents (Boké, Labé, Nzérékoré) are normalized using NFD normalization to ensure consistent agent ID creation between the frontend and backend.

### Formance Integration
- Uses Formance Ledger v2 API
- Double-entry accounting with postings (source/destination/amount)
- All transactions are atomic and immediately consistent
- The `world` account is used as the source for initial balances (unlimited balance)

### French Locale
All currency formatting uses `fr-FR` locale to display GNF (Guinean Franc) properly.

## Project Structure

```
frontend/
├── src/
│   ├── App.tsx           # Main application component
│   ├── services/
│   │   └── formance.ts   # Formance API service
│   └── index.css         # Global styles
├── server.js             # Reset API server
├── vite.config.ts        # Vite configuration
└── tailwind.config.js    # Tailwind configuration
```

## Development

This project uses:
- Vite for fast HMR (Hot Module Replacement)
- TypeScript for type safety
- ESLint for code quality
- Tailwind CSS for styling
