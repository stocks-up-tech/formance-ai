import express from 'express';
import { exec } from 'child_process';
import { promisify } from 'util';
import axios from 'axios';

const execAsync = promisify(exec);
const app = express();

app.use(express.json());

const FORMANCE_API = 'http://localhost/api/ledger/v2/kulu';

// Transaction endpoints for load testing
app.post('/api/p2p-transfer', async (req, res) => {
  try {
    const { sender, recipient, amount } = req.body;
    const asset = 'GNF/0';

    const response = await axios.post(`${FORMANCE_API}/transactions`, {
      postings: [
        { source: sender, destination: recipient, amount, asset },
        { source: sender, destination: 'platform_fees', amount: Math.max(500, Math.floor(amount * 0.01)), asset }
      ],
      metadata: { transaction_type: 'p2p_transfer', sender, recipient }
    });

    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/merchant-payment', async (req, res) => {
  try {
    const { customer, merchant, amount } = req.body;
    const asset = 'GNF/0';
    const commission = Math.floor(amount * 0.025);
    const merchantAmount = amount - commission;

    const response = await axios.post(`${FORMANCE_API}/transactions`, {
      postings: [
        { source: customer, destination: merchant, amount: merchantAmount, asset },
        { source: customer, destination: 'platform_commission', amount: commission, asset }
      ],
      metadata: { transaction_type: 'merchant_payment', customer, merchant }
    });

    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/agent-cashin', async (req, res) => {
  try {
    const { agent, user, amount } = req.body;
    const asset = 'GNF/0';
    const commission = Math.floor(amount * 0.005);
    const platformShare = Math.floor(commission * 0.7);
    const agentShare = Math.floor(commission * 0.3);

    const response = await axios.post(`${FORMANCE_API}/transactions`, {
      postings: [
        { source: 'cash_pool', destination: user, amount, asset },
        { source: 'cash_pool', destination: 'platform_fees', amount: platformShare, asset },
        { source: 'cash_pool', destination: agent, amount: agentShare, asset }
      ],
      metadata: { transaction_type: 'agent_cashin', agent, user }
    });

    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/agent-cashout', async (req, res) => {
  try {
    const { agent, user, amount } = req.body;
    const asset = 'GNF/0';
    const commission = Math.floor(amount * 0.005);
    const platformShare = Math.floor(commission * 0.7);
    const agentShare = Math.floor(commission * 0.3);

    const response = await axios.post(`${FORMANCE_API}/transactions`, {
      postings: [
        { source: user, destination: 'cash_pool', amount, asset },
        { source: user, destination: 'platform_fees', amount: platformShare, asset },
        { source: user, destination: agent, amount: agentShare, asset }
      ],
      metadata: { transaction_type: 'agent_cashout', agent, user }
    });

    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Endpoint to reset the ledger
app.post('/api/reset-ledger', async (req, res) => {
  try {
    console.log('Resetting ledger...');

    // Run docker compose down with volumes
    await execAsync('cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/stack && docker compose down -v');

    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Run docker compose up
    await execAsync('cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/stack && docker compose up -d');

    // Wait for services to start
    await new Promise(resolve => setTimeout(resolve, 10000));

    // Recreate the kulu ledger
    await execAsync('curl -X POST http://localhost/api/ledger/v2/kulu');

    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Add initial balances (increased 1000x for load testing)
    await axios.post('http://localhost/api/ledger/v2/kulu/transactions', {
      postings: [
        { source: "world", destination: "users:eric", amount: 500000000, asset: "GNF/0" },
        { source: "world", destination: "users:sid", amount: 750000000, asset: "GNF/0" },
        { source: "world", destination: "users:utkarsh", amount: 1000000000, asset: "GNF/0" },
        { source: "world", destination: "users:farid", amount: 800000000, asset: "GNF/0" },
        { source: "world", destination: "cash_pool", amount: 2147483647, asset: "GNF/0" },
        { source: "world", destination: "agents:conakry", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:kindia", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:boke", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:labe", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:mamou", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:faranah", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:kankan", amount: 1, asset: "GNF/0" },
        { source: "world", destination: "agents:nzerekore", amount: 1, asset: "GNF/0" }
      ],
      metadata: {
        transaction_type: "initial_balance",
        description: "Initial balances for demo users, cash pool, and agents (1000x for load testing)"
      }
    });

    res.json({ success: true, message: 'Ledger reset successfully' });
  } catch (error) {
    console.error('Error resetting ledger:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Reset API server running on port ${PORT}`);
});
