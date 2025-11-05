// Balance calculation and verification utilities

export interface TransactionRecord {
  type: 'p2p' | 'merchant' | 'cashin' | 'cashout';
  amount: number;
  sender?: string;
  recipient?: string;
  customer?: string;
  merchant?: string;
  agent?: string;
  user?: string;
}

export class BalanceCalculator {
  private balances: Map<string, number> = new Map();

  constructor(initialBalances: Record<string, number>) {
    Object.entries(initialBalances).forEach(([account, balance]) => {
      this.balances.set(account, balance);
    });
  }

  applyTransaction(tx: TransactionRecord): void {
    switch (tx.type) {
      case 'p2p':
        this.applyP2P(tx.sender!, tx.recipient!, tx.amount);
        break;
      case 'merchant':
        this.applyMerchantPayment(tx.customer!, tx.merchant!, tx.amount);
        break;
      case 'cashin':
        this.applyCashIn(tx.agent!, tx.user!, tx.amount);
        break;
      case 'cashout':
        this.applyCashOut(tx.agent!, tx.user!, tx.amount);
        break;
    }
  }

  private applyP2P(sender: string, recipient: string, amount: number): void {
    const fee = Math.max(500, Math.floor(amount * 0.01));
    this.deduct(sender, amount + fee);
    this.add(recipient, amount);
    this.add('platform_fees', fee);
  }

  private applyMerchantPayment(customer: string, merchant: string, amount: number): void {
    const commission = Math.floor(amount * 0.025);
    const merchantAmount = amount - commission;
    this.deduct(customer, amount);
    this.add(merchant, merchantAmount);
    this.add('platform_commission', commission);
  }

  private applyCashIn(agent: string, user: string, amount: number): void {
    const commission = Math.floor(amount * 0.005);
    const platformShare = Math.floor(commission * 0.7);
    const agentShare = Math.floor(commission * 0.3);

    this.deduct('cash_pool', amount + platformShare + agentShare);
    this.add(user, amount);
    this.add('platform_fees', platformShare);
    this.add(agent, agentShare);
  }

  private applyCashOut(agent: string, user: string, amount: number): void {
    const commission = Math.floor(amount * 0.005);
    const platformShare = Math.floor(commission * 0.7);
    const agentShare = Math.floor(commission * 0.3);

    this.deduct(user, amount + platformShare + agentShare);
    this.add('cash_pool', amount);
    this.add('platform_fees', platformShare);
    this.add(agent, agentShare);
  }

  private deduct(account: string, amount: number): void {
    const current = this.balances.get(account) || 0;
    this.balances.set(account, current - amount);
  }

  private add(account: string, amount: number): void {
    const current = this.balances.get(account) || 0;
    this.balances.set(account, current + amount);
  }

  getBalance(account: string): number {
    return this.balances.get(account) || 0;
  }

  getAllBalances(): Record<string, number> {
    return Object.fromEntries(this.balances);
  }

  compareWithActual(actualBalances: Record<string, number>): {
    matches: boolean;
    differences: Array<{account: string; expected: number; actual: number; diff: number}>;
  } {
    const differences: Array<{account: string; expected: number; actual: number; diff: number}> = [];

    // Check all accounts in expected balances
    for (const [account, expected] of this.balances) {
      const actual = actualBalances[account] || 0;
      if (Math.abs(expected - actual) > 0.01) { // Allow tiny floating point differences
        differences.push({
          account,
          expected,
          actual,
          diff: actual - expected
        });
      }
    }

    // Check for any extra accounts in actual balances
    for (const account of Object.keys(actualBalances)) {
      if (!this.balances.has(account)) {
        differences.push({
          account,
          expected: 0,
          actual: actualBalances[account],
          diff: actualBalances[account]
        });
      }
    }

    return {
      matches: differences.length === 0,
      differences
    };
  }
}
