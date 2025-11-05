import { test, expect } from '@playwright/test';
import axios from 'axios';
import { getTwoRandomUsers, randomUser, randomMerchant, randomProvince, randomAmount } from '../utils/test-data';
import type { LoadTestMetrics } from '../utils/report-generator';
import { ReportGenerator } from '../utils/report-generator';

const API_BASE_URL = 'http://localhost:3001/api';

test.describe('Mixed Scenario Load Test', () => {
  const TARGET_TRANSACTIONS = 10000;

  // Distribution: 50% P2P, 25% merchant, 15% cash-in, 10% cash-out
  const DISTRIBUTION = {
    p2p: 0.5,
    merchant: 0.25,
    cashin: 0.15,
    cashout: 0.1
  };

  const metrics: LoadTestMetrics = {
    testName: 'Mixed Scenario Load Test',
    totalTransactions: TARGET_TRANSACTIONS,
    successfulTransactions: 0,
    failedTransactions: 0,
    duration: 0,
    tps: 0,
    avgLatency: 0,
    minLatency: Infinity,
    maxLatency: 0,
    p95Latency: 0,
    p99Latency: 0
  };

  const latencies: number[] = [];

  test.beforeAll(async () => {
    console.log(`🚀 Starting Mixed Scenario Load Test (API Direct) - Target: ${TARGET_TRANSACTIONS} transactions`);
    console.log(`Distribution: ${DISTRIBUTION.p2p * 100}% P2P, ${DISTRIBUTION.merchant * 100}% Merchant, ${DISTRIBUTION.cashin * 100}% Cash-In, ${DISTRIBUTION.cashout * 100}% Cash-Out`);
  });

  test('should handle 10000 mixed transactions via API', async () => {
    const startTime = Date.now();

    for (let i = 0; i < TARGET_TRANSACTIONS; i++) {
      const txStart = Date.now();
      const rand = Math.random();

      try {
        if (rand < DISTRIBUTION.p2p) {
          // P2P Transfer
          const [sender, recipient] = getTwoRandomUsers();
          const amount = randomAmount(1000, 50000);

          await axios.post(`${API_BASE_URL}/p2p-transfer`, {
            sender,
            recipient,
            amount
          });

        } else if (rand < DISTRIBUTION.p2p + DISTRIBUTION.merchant) {
          // Merchant Payment
          const customer = randomUser();
          const merchant = randomMerchant();
          const amount = randomAmount(5000, 200000);

          await axios.post(`${API_BASE_URL}/merchant-payment`, {
            customer,
            merchant,
            amount
          });

        } else if (rand < DISTRIBUTION.p2p + DISTRIBUTION.merchant + DISTRIBUTION.cashin) {
          // Cash-In
          const user = randomUser();
          const province = randomProvince();
          const amount = randomAmount(10000, 500000);
          const agent = `agents:${province.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}`;

          await axios.post(`${API_BASE_URL}/agent-cashin`, {
            agent,
            user,
            amount
          });

        } else {
          // Cash-Out
          const user = randomUser();
          const province = randomProvince();
          const amount = randomAmount(5000, 100000);
          const agent = `agents:${province.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}`;

          await axios.post(`${API_BASE_URL}/agent-cashout`, {
            agent,
            user,
            amount
          });
        }

        const txLatency = Date.now() - txStart;
        latencies.push(txLatency);
        metrics.successfulTransactions++;
        metrics.minLatency = Math.min(metrics.minLatency, txLatency);
        metrics.maxLatency = Math.max(metrics.maxLatency, txLatency);

        if ((i + 1) % 1000 === 0) {
          console.log(`✅ Completed ${i + 1}/${TARGET_TRANSACTIONS} transactions`);
        }
      } catch (error) {
        metrics.failedTransactions++;
        console.error(`❌ Transaction ${i + 1} failed:`, error);
      }
    }

    const endTime = Date.now();
    metrics.duration = (endTime - startTime) / 1000;
    metrics.tps = metrics.successfulTransactions / metrics.duration;
    metrics.avgLatency = latencies.reduce((sum, l) => sum + l, 0) / latencies.length;

    // Calculate percentiles
    const sortedLatencies = latencies.sort((a, b) => a - b);
    metrics.p95Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.95)];
    metrics.p99Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.99)];

    console.log('\n📊 Mixed Scenario Load Test Results:');
    console.log(`Total: ${metrics.totalTransactions}`);
    console.log(`Success: ${metrics.successfulTransactions}`);
    console.log(`Failed: ${metrics.failedTransactions}`);
    console.log(`Duration: ${metrics.duration.toFixed(2)}s`);
    console.log(`TPS: ${metrics.tps.toFixed(2)}`);
    console.log(`Avg Latency: ${metrics.avgLatency.toFixed(0)}ms`);
    console.log(`P95 Latency: ${metrics.p95Latency.toFixed(0)}ms`);
    console.log(`P99 Latency: ${metrics.p99Latency.toFixed(0)}ms`);

    // Generate report
    ReportGenerator.generateLoadTestReport([metrics], 'tests/reports/mixed-load-test.html');

    // Assertions
    expect(metrics.successfulTransactions).toBeGreaterThan(TARGET_TRANSACTIONS * 0.95);
    expect(metrics.avgLatency).toBeLessThan(5000);
  });
});
