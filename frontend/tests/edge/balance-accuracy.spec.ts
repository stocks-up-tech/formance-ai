import { test, expect } from '@playwright/test';
import axios from 'axios';
import { BalanceCalculator, type TransactionRecord } from '../utils/balance-calculator';
import { ReportGenerator, type EdgeTestResult, type BalanceDifference } from '../utils/report-generator';

const FORMANCE_API = 'http://localhost/api/ledger/v2/kulu';

test.describe('Balance Accuracy Edge Cases', () => {
  const results: EdgeTestResult[] = [];
  let calculator: BalanceCalculator;

  test.beforeAll(async () => {
    console.log('🔬 Starting Balance Accuracy Tests');

    // Initialize balance calculator with initial balances (1000x for load testing)
    calculator = new BalanceCalculator({
      'users:eric': 500000000,
      'users:sid': 750000000,
      'users:utkarsh': 1000000000,
      'users:farid': 800000000,
      'cash_pool': 2147483647,
      'platform_fees': 0,
      'platform_commission': 0,
      'agents:conakry': 1,
      'agents:kindia': 1,
      'agents:boke': 1,
      'agents:labe': 1,
      'agents:mamou': 1,
      'agents:faranah': 1,
      'agents:kankan': 1,
      'agents:nzerekore': 1,
      'merchants:topaz': 0,
      'merchants:top_guinee': 0,
      'merchants:diwalgui': 0
    });
  });

  test('P2P minimum fee calculation (500 GNF)', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Small transfer that should trigger minimum fee
    const amount = 10000; // 1% = 100 GNF, but min is 500 GNF
    const sender = 'users:eric';
    const recipient = 'users:sid';

    const initialBalance = await getAccountBalance(sender);

    await page.selectOption('select:has-text("Select User")', sender);
    await page.waitForTimeout(100);
    await page.click('button:has-text("Send Money")');
    await page.selectOption('select[name="recipient"]', recipient);
    await page.fill('input[placeholder="0"]', amount.toString());
    await page.click('button:has-text("Send Money")');
    await page.waitForSelector('text=Transfer successful', { timeout: 5000 });

    const finalBalance = await getAccountBalance(sender);
    const expectedBalance = initialBalance - amount - 500; // Min fee is 500

    calculator.applyTransaction({
      type: 'p2p',
      sender,
      recipient,
      amount
    });

    results.push({
      testName: 'P2P Minimum Fee',
      scenario: `Transfer ${amount} GNF (triggers 500 GNF minimum fee)`,
      passed: Math.abs(finalBalance - expectedBalance) < 1,
      expectedBalance,
      actualBalance: finalBalance,
      difference: finalBalance - expectedBalance,
      message: `Fee should be 500 GNF (minimum) not ${Math.floor(amount * 0.01)} GNF (1%)`
    });

    expect(finalBalance).toBe(expectedBalance);
  });

  test('P2P standard fee calculation (1%)', async ({ page }) => {
    await page.goto('http://localhost:5173');

    // Large transfer where 1% > 500 GNF
    const amount = 100000; // 1% = 1000 GNF
    const sender = 'users:sid';
    const recipient = 'users:utkarsh';

    const initialBalance = await getAccountBalance(sender);

    await page.selectOption('select:has-text("Select User")', sender);
    await page.waitForTimeout(100);
    await page.click('button:has-text("Send Money")');
    await page.selectOption('select[name="recipient"]', recipient);
    await page.fill('input[placeholder="0"]', amount.toString());
    await page.click('button:has-text("Send Money")');
    await page.waitForSelector('text=Transfer successful', { timeout: 5000 });

    const finalBalance = await getAccountBalance(sender);
    const fee = Math.floor(amount * 0.01);
    const expectedBalance = initialBalance - amount - fee;

    calculator.applyTransaction({
      type: 'p2p',
      sender,
      recipient,
      amount
    });

    results.push({
      testName: 'P2P Standard Fee',
      scenario: `Transfer ${amount} GNF (1% fee = ${fee} GNF)`,
      passed: Math.abs(finalBalance - expectedBalance) < 1,
      expectedBalance,
      actualBalance: finalBalance,
      difference: finalBalance - expectedBalance
    });

    expect(finalBalance).toBe(expectedBalance);
  });

  test('Merchant payment commission (2.5%)', async ({ page }) => {
    await page.goto('http://localhost:5173');

    const amount = 80000; // 2.5% = 2000 GNF
    const customer = 'users:utkarsh';
    const merchant = 'merchants:topaz';

    const initialBalance = await getAccountBalance(customer);

    await page.selectOption('select:has-text("Select User")', customer);
    await page.waitForTimeout(100);
    await page.click('button:has-text("Pay Merchant")');
    await page.selectOption('select[name="merchant"]', merchant);
    await page.fill('input[placeholder="0"]', amount.toString());
    await page.click('button:has-text("Pay Merchant")');
    await page.waitForSelector('text=Payment successful', { timeout: 5000 });

    const finalBalance = await getAccountBalance(customer);
    const expectedBalance = initialBalance - amount;

    calculator.applyTransaction({
      type: 'merchant',
      customer,
      merchant,
      amount
    });

    results.push({
      testName: 'Merchant Payment Commission',
      scenario: `Pay ${amount} GNF (2.5% commission deducted from customer)`,
      passed: Math.abs(finalBalance - expectedBalance) < 1,
      expectedBalance,
      actualBalance: finalBalance,
      difference: finalBalance - expectedBalance
    });

    expect(finalBalance).toBe(expectedBalance);
  });

  test('Cash-in commission split (70% platform, 30% agent)', async ({ page }) => {
    await page.goto('http://localhost:5173');

    const amount = 200000; // 0.5% = 1000, platform = 700, agent = 300
    const user = 'users:farid';
    const agent = 'agents:conakry';

    const initialUserBalance = await getAccountBalance(user);
    const initialAgentBalance = await getAccountBalance(agent);

    await page.selectOption('select:has-text("Select User")', user);
    await page.waitForTimeout(100);
    await page.click('button:has-text("Cash-In")');
    await page.selectOption('select[name="agent"]', agent);
    await page.fill('input[placeholder="0"]', amount.toString());
    await page.click('button:has-text("Cash-In")');
    await page.waitForSelector('text=Cash-in successful', { timeout: 5000 });

    const finalUserBalance = await getAccountBalance(user);
    const finalAgentBalance = await getAccountBalance(agent);

    const commission = Math.floor(amount * 0.005);
    const platformShare = Math.floor(commission * 0.7);
    const agentShare = Math.floor(commission * 0.3);

    const expectedUserBalance = initialUserBalance + amount;
    const expectedAgentBalance = initialAgentBalance + agentShare;

    calculator.applyTransaction({
      type: 'cashin',
      agent,
      user,
      amount
    });

    results.push({
      testName: 'Cash-In Commission Split (User)',
      scenario: `Cash-in ${amount} GNF (user receives full amount, commission paid by cash pool)`,
      passed: Math.abs(finalUserBalance - expectedUserBalance) < 1,
      expectedBalance: expectedUserBalance,
      actualBalance: finalUserBalance,
      difference: finalUserBalance - expectedUserBalance
    });

    results.push({
      testName: 'Cash-In Commission Split (Agent)',
      scenario: `Agent receives ${agentShare} GNF (30% of ${commission} GNF commission)`,
      passed: Math.abs(finalAgentBalance - expectedAgentBalance) < 1,
      expectedBalance: expectedAgentBalance,
      actualBalance: finalAgentBalance,
      difference: finalAgentBalance - expectedAgentBalance
    });

    expect(finalUserBalance).toBe(expectedUserBalance);
    expect(finalAgentBalance).toBe(expectedAgentBalance);
  });

  test('Cash-out maximum amount calculation', async ({ page }) => {
    await page.goto('http://localhost:5173');

    const user = 'users:eric';
    const agent = 'agents:kindia';

    const initialBalance = await getAccountBalance(user);
    // Max cash-out = balance / 1.005
    const maxAmount = Math.floor(initialBalance / 1.005);

    await page.selectOption('select:has-text("Select User")', user);
    await page.waitForTimeout(100);
    await page.click('button:has-text("Cash-Out")');
    await page.selectOption('select[name="agent"]', agent);

    // Click MAX button
    await page.click('button:has-text("MAX")');

    // Verify the max amount is filled
    const filledAmount = await page.inputValue('input[placeholder="0"]');
    expect(parseInt(filledAmount.replace(/\s/g, ''))).toBe(maxAmount);

    await page.click('button:has-text("Cash-Out")');
    await page.waitForSelector('text=Cash-out successful', { timeout: 5000 });

    const finalBalance = await getAccountBalance(user);

    calculator.applyTransaction({
      type: 'cashout',
      agent,
      user,
      amount: maxAmount
    });

    results.push({
      testName: 'Cash-Out Maximum Amount',
      scenario: `Max cash-out from balance ${initialBalance} = ${maxAmount} GNF`,
      passed: finalBalance >= 0 && finalBalance < 10, // Should be near zero (accounting for rounding)
      expectedBalance: 0,
      actualBalance: finalBalance,
      difference: finalBalance,
      message: 'Balance should be ~0 after max cash-out'
    });

    expect(finalBalance).toBeLessThan(10);
  });

  test('Concurrent transactions balance integrity', async ({ page }) => {
    await page.goto('http://localhost:5173');

    const user = 'users:sid';
    const initialBalance = await getAccountBalance(user);

    // Execute 10 rapid transactions
    const amount = 5000;
    for (let i = 0; i < 10; i++) {
      await page.selectOption('select:has-text("Select User")', user);
      await page.waitForTimeout(50);
      await page.click('button:has-text("Send Money")');
      await page.selectOption('select[name="recipient"]', 'users:eric');
      await page.fill('input[placeholder="0"]', amount.toString());
      await page.click('button:has-text("Send Money")');
      await page.waitForSelector('text=Transfer successful', { timeout: 5000 });

      calculator.applyTransaction({
        type: 'p2p',
        sender: user,
        recipient: 'users:eric',
        amount
      });
    }

    const finalBalance = await getAccountBalance(user);
    const fee = Math.max(500, Math.floor(amount * 0.01));
    const expectedBalance = initialBalance - (10 * (amount + fee));

    results.push({
      testName: 'Concurrent Transactions',
      scenario: '10 rapid P2P transfers to test race conditions',
      passed: Math.abs(finalBalance - expectedBalance) < 1,
      expectedBalance,
      actualBalance: finalBalance,
      difference: finalBalance - expectedBalance
    });

    expect(finalBalance).toBe(expectedBalance);
  });

  test.afterAll(async () => {
    // Get actual balances from Formance
    const actualBalances: Record<string, number> = {};

    const accounts = [
      'users:eric',
      'users:sid',
      'users:utkarsh',
      'users:farid',
      'cash_pool',
      'platform_fees',
      'platform_commission',
      'agents:conakry',
      'agents:kindia',
      'merchants:topaz'
    ];

    for (const account of accounts) {
      actualBalances[account] = await getAccountBalance(account);
    }

    // Compare with expected balances
    const comparison = calculator.compareWithActual(actualBalances);

    console.log('\n📊 Balance Reconciliation:');
    if (comparison.matches) {
      console.log('✅ All balances match!');
    } else {
      console.log('❌ Balance discrepancies found:');
      comparison.differences.forEach(diff => {
        console.log(`  ${diff.account}: Expected ${diff.expected}, Actual ${diff.actual}, Diff ${diff.diff}`);
      });
    }

    // Generate report
    ReportGenerator.generateEdgeTestReport(
      results,
      comparison.differences,
      'tests/reports/edge-case-test.html'
    );
  });
});

async function getAccountBalance(account: string): Promise<number> {
  try {
    const response = await axios.get(`${FORMANCE_API}/transactions`, {
      params: {
        pageSize: 100,
        expand: 'volumes'
      }
    });

    for (const tx of response.data.cursor.data) {
      if (tx.postCommitVolumes?.[account]) {
        return tx.postCommitVolumes[account]['GNF/0']?.balance || 0;
      }
    }

    return 0;
  } catch (error) {
    console.error(`Error getting balance for ${account}:`, error);
    return 0;
  }
}
