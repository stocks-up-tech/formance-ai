# Kulu-Formance PoC - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Prerequisites
- Docker Desktop installed and running
- Node.js 18+ installed
- Terminal/Command Line access

---

## Step 1: Start Formance Stack

```bash
# Navigate to the stack directory
cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/stack

# Start all Formance services
docker-compose up -d

# Verify services are running
docker-compose ps
```

**Expected Output:**
```
NAME               STATUS              PORTS
stack-gateway-1    Up                  0.0.0.0:80->80/tcp
stack-ledger-1     Up (healthy)
stack-postgres-1   Up (healthy)        0.0.0.0:5432->5432/tcp
```

---

## Step 2: Verify Formance API

```bash
# Test API connectivity
curl http://localhost/api/ledger/_info

# Should return:
# {"data":{"server":"ledger","version":"develop",...}}
```

---

## Step 3: Create Kulu Ledger & Initial Data

```bash
# Create Kulu ledger
curl -X POST http://localhost/api/ledger/v2/kulu

# Add initial user balances
curl -X POST http://localhost/api/ledger/v2/kulu/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "postings": [
      {"source": "world", "destination": "users:alice", "amount": 100000, "asset": "USD/2"},
      {"source": "world", "destination": "users:bob", "amount": 500000, "asset": "USD/2"},
      {"source": "world", "destination": "users:charlie", "amount": 300000, "asset": "USD/2"}
    ],
    "metadata": {"transaction_type": "initial_deposit"}
  }'
```

**Result:**
- Alice: $1,000.00
- Bob: $5,000.00
- Charlie: $3,000.00

---

## Step 4: Start Kulu Demo Frontend

```bash
# Navigate to frontend directory
cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/kulu-demo/frontend

# Install dependencies (first time only)
npm install

# Start development server
npm run dev
```

**Access the demo:** http://localhost:5173/

---

## Step 5: Try the Demo!

### Test P2P Transfer

1. **Open browser:** http://localhost:5173/
2. **Select user:** Choose "Alice" from dropdown
3. **Navigate:** Click "Send Money (P2P)" tab
4. **Enter details:**
   - Recipient: `users:bob`
   - Amount: `50.00`
5. **Click:** "Send Money"
6. **Verify:** Check transaction appears in "Recent Transactions"
7. **Switch to Bob:** See balance increased to $5,050.00

### Switch Between Users

- Select different users from dropdown (Alice, Bob, Charlie)
- Observe different balances
- Perform transfers between any users

---

## 🎨 What You'll See

### Kulu-Branded Interface
- **Header:** Kulu logo with "Powered by Formance"
- **Balance Card:** Gradient blue card with balance
- **Tabs:** Send Money (P2P), Pay Merchant, Agent Cash-In
- **Transaction History:** Recent transfers with timestamps
- **Footer:** "Allow yourself more!" tagline

### Kulu Brand Colors
- Medium Blue (#133E94) - Primary
- Blue (#58AFEB) - Accents
- Light Blue (#D3EFFE) - Backgrounds

---

## 📊 Demo Data

### Users
- **Alice:** $1,000.00 (users:alice)
- **Bob:** $5,000.00 (users:bob)
- **Charlie:** $3,000.00 (users:charlie)

### Fee Structure
- **P2P Transfers:** 1.5% (min $0.50, max $500)
- **Merchant Payments:** 2.5% commission
- **Agent Cash-In:** 0.5% agent commission

---

## 🛠️ Troubleshooting

### Docker not starting?
```bash
# Check Docker is running
docker ps

# Restart Docker Desktop if needed
```

### Port 80 already in use?
```bash
# Stop the conflicting service or change Formance port
# Edit stack/docker-compose.yml and change port 80 to 8080
```

### Frontend errors?
```bash
# Clear cache and reinstall
cd kulu-demo/frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Formance API not responding?
```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs ledger
docker-compose logs gateway

# Restart services
docker-compose restart
```

---

## 🧹 Cleanup

### Stop Services
```bash
# Stop Formance stack
cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/stack
docker-compose down

# Stop frontend
# Press Ctrl+C in the terminal running npm run dev
```

### Complete Cleanup (Remove Data)
```bash
# Stop and remove all containers and volumes
docker-compose down -v

# This will delete all ledger data
```

---

## 📝 Next Steps

After exploring the demo:

1. **Review Documentation:** Read `/kulu-demo/README.md`
2. **Explore Numscripts:** Check `/kulu-demo/numscripts/` for financial logic
3. **Test Scenarios:** Try different transfer amounts and users
4. **Check Formance API:** Use curl to explore API endpoints

---

## 🎯 Key Demo Points

### For Technical Stakeholders
- Formance Ledger API integration
- Numscript financial logic
- Docker containerization
- RESTful API architecture

### For Business Stakeholders
- Kulu brand consistency maintained
- P2P transfer functionality
- Fee structure implementation
- User experience preserved

### For Product Team
- Mobile-first responsive design
- Real-time balance updates
- Transaction history
- Multi-user support

---

## 📞 Support

**Questions or Issues?**
- Check main README: `/kulu-demo/README.md`
- Formance Docs: https://docs.formance.com
- Email: eric@kulu.com

---

**🚀 You're all set! Enjoy exploring the Kulu-Formance PoC!**

*"Allow yourself more with Kulu!"*
