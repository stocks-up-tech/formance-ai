import axios from 'axios';

const FORMANCE_API = '/api/ledger/v2/kulu';

export interface Transaction {
  id: number;
  timestamp: string;
  postings: Posting[];
  metadata?: Record<string, any>;
  postCommitVolumes?: {
    [account: string]: {
      [asset: string]: {
        input: number;
        output: number;
        balance: number;
      };
    };
  };
}

export interface Posting {
  source: string;
  destination: string;
  amount: number;
  asset: string;
}

export interface Account {
  address: string;
  metadata?: Record<string, any>;
  volumes?: {
    [asset: string]: {
      input: number;
      output: number;
      balance: number;
    };
  };
}

export interface Balance {
  asset: string;
  balance: number;
}

class FormanceService {
  async createTransaction(postings: Posting[], metadata?: Record<string, any>): Promise<Transaction> {
    const response = await axios.post(`${FORMANCE_API}/transactions`, {
      postings,
      metadata,
    });
    return response.data.data;
  }

  async getAccount(address: string): Promise<Account> {
    const response = await axios.get(`${FORMANCE_API}/accounts/${address}`);
    return response.data.data;
  }

  async getAccountBalances(address: string): Promise<Balance[]> {
    // Get all transactions and find the latest one to get current balances
    // We can't use the aggregate API as it seems to have caching issues
    const txResponse = await axios.get(`${FORMANCE_API}/transactions`, {
      params: {
        pageSize: 100,
        expand: 'volumes'
      },
    });

    // Iterate through transactions from newest to oldest to find balance
    for (const tx of txResponse.data.cursor.data) {
      if (tx.postCommitVolumes?.[address]) {
        const volumes = tx.postCommitVolumes[address];
        return Object.entries(volumes).map(([asset, vol]: [string, any]) => ({
          asset,
          balance: vol.balance || 0,
        }));
      }
    }

    // If no transactions found involving this account, return 0 balance
    return [{ asset: 'GNF/0', balance: 0 }];
  }

  async getTransactions(limit: number = 10): Promise<Transaction[]> {
    const response = await axios.get(`${FORMANCE_API}/transactions`, {
      params: {
        pageSize: limit,
        expand: 'volumes'
      },
    });
    return response.data.cursor.data;
  }

  // Kulu-specific operations
  async p2pTransfer(sender: string, recipient: string, amount: number, asset: string = 'GNF/0') {
    return this.createTransaction(
      [
        {
          source: sender,
          destination: recipient,
          amount,
          asset,
        },
        {
          source: sender,
          destination: 'platform_fees',
          amount: Math.max(500, Math.floor(amount * 0.01)), // 1% fee, min 500 GNF
          asset,
        },
      ],
      {
        transaction_type: 'p2p_transfer',
        sender,
        recipient,
      }
    );
  }

  async merchantPayment(customer: string, merchant: string, amount: number, asset: string = 'GNF/0') {
    const commission = Math.floor(amount * 0.025); // 2.5% commission
    const merchantAmount = amount - commission;

    return this.createTransaction(
      [
        {
          source: customer,
          destination: merchant,
          amount: merchantAmount,
          asset,
        },
        {
          source: customer,
          destination: 'platform_commission',
          amount: commission,
          asset,
        },
      ],
      {
        transaction_type: 'merchant_payment',
        customer,
        merchant,
      }
    );
  }

  async agentCashIn(agent: string, user: string, amount: number, asset: string = 'GNF/0') {
    const commission = Math.floor(amount * 0.005); // 0.5% commission
    const platformShare = Math.floor(commission * 0.7); // 70% to platform_fees
    const agentShare = Math.floor(commission * 0.3); // 30% to agent

    return this.createTransaction(
      [
        {
          source: 'cash_pool',
          destination: user,
          amount,
          asset,
        },
        {
          source: 'cash_pool',
          destination: 'platform_fees',
          amount: platformShare,
          asset,
        },
        {
          source: 'cash_pool',
          destination: `${agent}`,
          amount: agentShare,
          asset,
        },
      ],
      {
        transaction_type: 'agent_cashin',
        agent,
        user,
      }
    );
  }

  async agentCashOut(agent: string, user: string, amount: number, asset: string = 'GNF/0') {
    const commission = Math.floor(amount * 0.005); // 0.5% commission
    const platformShare = Math.floor(commission * 0.7); // 70% to platform_fees
    const agentShare = Math.floor(commission * 0.3); // 30% to agent

    return this.createTransaction(
      [
        {
          source: user,
          destination: 'cash_pool',
          amount,
          asset,
        },
        {
          source: user,
          destination: 'platform_fees',
          amount: platformShare,
          asset,
        },
        {
          source: user,
          destination: `${agent}`,
          amount: agentShare,
          asset,
        },
      ],
      {
        transaction_type: 'agent_cashout',
        agent,
        user,
      }
    );
  }

  async deleteLedger(): Promise<void> {
    const response = await axios.post('/api/reset-ledger');
    return response.data;
  }
}

export default new FormanceService();
