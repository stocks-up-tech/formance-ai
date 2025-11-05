# Kulu-Formance PoC - Project Structure

## 📁 Directory Overview

```
formance_ai/
├── stack/                          # Formance Stack (Docker)
│   ├── docker-compose.yml          # Main stack configuration
│   ├── .local/                     # Local configurations
│   └── README.md                   # Formance stack docs
│
└── kulu-demo/                      # Kulu Demo Application
    ├── frontend/                   # React Demo App
    │   ├── src/
    │   │   ├── App.tsx            # Main Kulu interface
    │   │   ├── index.css          # Kulu brand styles
    │   │   └── services/
    │   │       └── formance.ts    # Formance API client
    │   ├── public/                # Static assets
    │   ├── package.json           # Dependencies
    │   ├── tailwind.config.js     # Kulu brand colors
    │   └── vite.config.ts         # Build configuration
    │
    ├── numscripts/                # Formance Numscript Files
    │   ├── p2p_transfer.numscript          # P2P with fees
    │   ├── merchant_payment.numscript      # P2B with commission
    │   ├── agent_cashin.numscript          # Agent deposits
    │   ├── marketplace_escrow.numscript    # Hold funds
    │   └── escrow_release.numscript        # Release funds
    │
    ├── docs/                      # Documentation
    │   └── (future: diagrams, specs)
    │
    ├── README.md                  # Complete technical documentation
    ├── QUICKSTART.md              # 5-minute setup guide
    ├── DEMO_SUMMARY.md            # Executive summary
    └── PROJECT_STRUCTURE.md       # This file
```

---

## 🔧 Key Files Explained

### Formance Stack Configuration

#### `stack/docker-compose.yml`
- **Purpose:** Orchestrates all Formance services
- **Services:** Ledger, Payments, Gateway, PostgreSQL
- **Ports:** 80 (API), 5432 (PostgreSQL)
- **Usage:** `docker-compose up -d`

---

### Frontend Application

#### `frontend/src/App.tsx`
- **Purpose:** Main Kulu wallet interface
- **Features:**
  - User selection (Alice, Bob, Charlie)
  - Balance display with Kulu branding
  - P2P transfer form
  - Transaction history
- **Integration:** Formance API via services/formance.ts

#### `frontend/src/services/formance.ts`
- **Purpose:** Formance API client & business logic
- **Methods:**
  - `createTransaction()` - Generic transaction
  - `p2pTransfer()` - P2P with fees
  - `merchantPayment()` - P2B with commission
  - `agentCashIn()` - Agent deposits
  - `getAccount()` - Get account details
  - `getAccountBalances()` - Get balances
  - `getTransactions()` - Get transaction history

#### `frontend/src/index.css`
- **Purpose:** Kulu brand styles with Tailwind
- **Includes:**
  - Inter font import
  - Custom Tailwind components (.btn-primary, .card)
  - Kulu color scheme
  - Responsive utilities

#### `frontend/tailwind.config.js`
- **Purpose:** Kulu brand color configuration
- **Colors:**
  - `kulu-blue`: #58AFEB
  - `kulu-medium-blue`: #133E94
  - `kulu-dark-blue`: #0A2360
  - `kulu-light-blue`: #D3EFFE
- **Font:** Inter family

---

### Numscript Financial Logic

#### `numscripts/p2p_transfer.numscript`
- **Purpose:** Person-to-Person money transfer
- **Logic:**
  - Transfer amount from sender to recipient
  - Calculate fee: max(min_fee, min(amount * 1.5%, max_fee))
  - Send fee to platform_fees account
- **Variables:** sender, recipient, amount, fee

#### `numscripts/merchant_payment.numscript`
- **Purpose:** Customer pays merchant (P2B)
- **Logic:**
  - Calculate 2.5% platform commission
  - Transfer (amount - commission) to merchant
  - Send commission to platform_commission
- **Use Cases:** POS payments, QR codes

#### `numscripts/agent_cashin.numscript`
- **Purpose:** Agent deposits cash into user wallet
- **Logic:**
  - Transfer amount from cash_pool to user
  - Pay agent 0.5% commission
  - Agent provides cash (debit from agent float)
- **Flow:** Cash → User Wallet + Agent Commission

#### `numscripts/marketplace_escrow.numscript`
- **Purpose:** Hold funds until delivery
- **Logic:**
  - Transfer funds from buyer to escrow account
  - Hold until release trigger
- **Use Case:** Marketplace transactions

#### `numscripts/escrow_release.numscript`
- **Purpose:** Release escrowed funds to seller
- **Logic:**
  - Calculate 3% marketplace commission
  - Transfer (amount - commission) to seller
  - Send commission to platform_commission
- **Trigger:** Delivery confirmation

---

### Documentation Files

#### `README.md`
- **Audience:** Technical team, developers
- **Contents:**
  - Full architecture overview
  - Setup instructions
  - API documentation
  - Performance metrics
  - Migration strategy
  - Testing guide
  - Deployment options

#### `QUICKSTART.md`
- **Audience:** Anyone trying the demo
- **Contents:**
  - 5-minute setup guide
  - Step-by-step instructions
  - Demo scenarios
  - Troubleshooting
  - Expected outputs

#### `DEMO_SUMMARY.md`
- **Audience:** Executives, decision-makers
- **Contents:**
  - Executive summary
  - Key achievements
  - Cost comparison
  - Feature comparison
  - Recommendations
  - Next steps

#### `PROJECT_STRUCTURE.md` (This File)
- **Audience:** Developers, new team members
- **Contents:**
  - Directory structure
  - File explanations
  - Configuration details
  - Quick reference

---

## 🚀 Running the PoC

### 1. Start Formance Stack
```bash
cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/stack
docker-compose up -d
```

### 2. Initialize Ledger & Data
```bash
# Create ledger
curl -X POST http://localhost/api/ledger/v2/kulu

# Add users with balances
curl -X POST http://localhost/api/ledger/v2/kulu/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "postings": [
      {"source": "world", "destination": "users:alice", "amount": 100000, "asset": "USD/2"},
      {"source": "world", "destination": "users:bob", "amount": 500000, "asset": "USD/2"},
      {"source": "world", "destination": "users:charlie", "amount": 300000, "asset": "USD/2"}
    ]
  }'
```

### 3. Start Frontend
```bash
cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/kulu-demo/frontend
npm install
npm run dev
```

### 4. Access Demo
- **Frontend:** http://localhost:5173/
- **Formance API:** http://localhost/api
- **Ledger Info:** http://localhost/api/ledger/_info

---

## 🧩 Key Dependencies

### Backend (Formance Stack)
- **Ledger:** v2.2.0 (ghcr.io/formancehq/ledger)
- **Payments:** v3.0.1 (ghcr.io/formancehq/payments)
- **Gateway:** Caddy 2.7.5
- **Database:** PostgreSQL 15-alpine
- **Container:** Docker Compose v2.31

### Frontend
- **Framework:** React 18.3
- **Language:** TypeScript 5.6
- **Build Tool:** Vite 7.1
- **Styling:** TailwindCSS 3.4
- **HTTP Client:** Axios 1.7
- **Routing:** React Router 7.1

---

## 🎨 Kulu Brand Assets

### Colors (from tailwind.config.js)
```javascript
colors: {
  'kulu-blue': '#58AFEB',
  'kulu-medium-blue': '#133E94',
  'kulu-dark-blue': '#0A2360',
  'kulu-light-blue': '#D3EFFE',
}
```

### Typography
- **Font:** Inter (Google Fonts)
- **Headlines:** Black Italic (900 weight)
- **Body:** Regular (400) / Medium (500)
- **Buttons:** SemiBold (600)

### Components
- **Cards:** `.card` - White bg, rounded, shadow
- **Buttons:** `.btn-primary`, `.btn-secondary`
- **Inputs:** `.input-field` - Kulu blue focus

---

## 🔗 API Endpoints Used

### Formance Ledger API

#### Get Ledger Info
```
GET http://localhost/api/ledger/_info
```

#### Create Ledger
```
POST http://localhost/api/ledger/v2/{ledger_name}
```

#### Create Transaction
```
POST http://localhost/api/ledger/v2/{ledger_name}/transactions
Body: { postings: [], metadata: {} }
```

#### Get Account
```
GET http://localhost/api/ledger/v2/{ledger_name}/accounts/{address}
```

#### Get Account Balances
```
GET http://localhost/api/ledger/v2/{ledger_name}/aggregate/balances?address={address}
```

#### List Transactions
```
GET http://localhost/api/ledger/v2/{ledger_name}/transactions?pageSize={limit}
```

---

## 📊 Data Models

### Transaction
```typescript
{
  id: number;
  timestamp: string;
  postings: Posting[];
  metadata?: Record<string, any>;
  reverted: boolean;
  postCommitVolumes: VolumeMap;
}
```

### Posting
```typescript
{
  source: string;        // e.g., "users:alice"
  destination: string;   // e.g., "users:bob"
  amount: number;        // In cents (USD/2)
  asset: string;         // e.g., "USD/2"
}
```

### Account
```typescript
{
  address: string;       // e.g., "users:alice"
  metadata?: Record<string, any>;
  volumes?: {
    [asset: string]: {
      input: number;
      output: number;
      balance: number;
    };
  };
}
```

---

## 🧪 Test Scenarios

### Scenario 1: Basic P2P Transfer
1. Select Alice
2. Send $50 to Bob
3. Fee: $0.75 (1.5%)
4. Total: $50.75 deducted
5. Bob receives: $50.00

### Scenario 2: Minimum Fee
1. Select Bob
2. Send $10 to Charlie
3. Fee: $0.50 (minimum)
4. Total: $10.50 deducted
5. Charlie receives: $10.00

### Scenario 3: Multi-User Flow
1. Alice → Bob: $100
2. Bob → Charlie: $200
3. Charlie → Alice: $50
4. Verify all balances correct

---

## 🛠️ Configuration Files

### `package.json` (Frontend)
- Scripts: `dev`, `build`, `preview`
- Dependencies: React, TypeScript, TailwindCSS, Axios
- Dev Dependencies: Vite, ESLint, PostCSS

### `vite.config.ts`
- React plugin
- Dev server port: 5173
- Build output: dist/

### `tsconfig.json`
- Strict mode enabled
- Module: ESNext
- Target: ES2020

### `postcss.config.js`
- TailwindCSS plugin
- Autoprefixer

---

## 📈 Performance Targets

### Current (PoC)
- Transaction: <500ms
- API Response: <100ms
- Page Load: <2s

### Production Goals
- Transaction: <200ms
- API Response: <50ms
- Page Load: <1s
- Uptime: 99.95%

---

## 🔐 Security Checklist (Production)

- [ ] OAuth 2.0 authentication
- [ ] JWT token validation
- [ ] TLS 1.3 encryption
- [ ] Rate limiting (100 req/min)
- [ ] CORS policy configured
- [ ] Input validation & sanitization
- [ ] SQL injection prevention
- [ ] XSS protection
- [ ] CSRF tokens
- [ ] Audit logging
- [ ] Data encryption at rest
- [ ] Regular security audits

---

## 📦 Deployment Checklist

### Development
- [✅] Docker Compose working
- [✅] Formance API accessible
- [✅] Frontend running locally
- [✅] Sample data created

### Staging
- [ ] Kubernetes cluster setup
- [ ] Helm charts configured
- [ ] Database replication
- [ ] Monitoring enabled
- [ ] Logging configured

### Production
- [ ] SSL certificates
- [ ] Load balancer
- [ ] Auto-scaling policies
- [ ] Backup strategy
- [ ] Disaster recovery plan
- [ ] CDN for static assets

---

## 🔄 Git Workflow (Recommended)

### Branches
- `main` - Production-ready code
- `develop` - Integration branch
- `feature/*` - New features
- `hotfix/*` - Urgent fixes

### Commits
```bash
# Feature
git checkout -b feature/merchant-payments
git commit -m "feat: Add merchant payment UI"

# Fix
git checkout -b hotfix/balance-display
git commit -m "fix: Correct balance formatting"
```

---

## 📞 Support Resources

### Formance
- **Docs:** https://docs.formance.com
- **GitHub:** https://github.com/formancehq/stack
- **Community:** https://github.com/formancehq/stack/discussions

### Kulu Project
- **Lead:** Eric (eric@kulu.com)
- **Repo:** Private (Finwaise)
- **Documentation:** This folder

---

## ✅ Quick Reference Commands

### Docker
```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f ledger

# Stop services
docker-compose down

# Clean everything
docker-compose down -v
```

### Formance API
```bash
# Check health
curl http://localhost/api/ledger/_info

# Create ledger
curl -X POST http://localhost/api/ledger/v2/kulu

# Get balances
curl "http://localhost/api/ledger/v2/kulu/aggregate/balances?address=users:alice"
```

### Frontend
```bash
# Install
npm install

# Run dev
npm run dev

# Build
npm run build

# Preview build
npm run preview
```

---

**Last Updated:** October 3, 2025
**Version:** 1.0.0 (PoC Complete)
**Status:** ✅ Ready for Review
