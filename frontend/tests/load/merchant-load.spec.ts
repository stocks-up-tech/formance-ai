import { test, expect } from '@playwright/test';
import axios from 'axios';
import { randomUser, randomMerchant, randomAmount } from '../utils/test-data';
import type { LoadTestMetrics } from '../utils/report-generator';
import { ReportGenerator } from '../utils/report-generator';

const API_BASE_URL = 'http://localhost:3001/api';

test.describe('Merchant Payment Load Test', () => {
  const TARGET_TRANSACTIONS = 2000;
  const metrics: LoadTestMetrics = {
    testName: 'Merchant Payment Load Test',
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
    console.log(`🚀 Starting Merchant Payment Load Test (API Direct) - Target: ${TARGET_TRANSACTIONS} transactions`);
  });

  test('should handle 2000 merchant payments via API', async () => {
    const startTime = Date.now();

    for (let i = 0; i < TARGET_TRANSACTIONS; i++) {
      const txStart = Date.now();

      try {
        const customer = randomUser();
        const merchant = randomMerchant();
        const amount = randomAmount(5000, 200000);

        await axios.post(`${API_BASE_URL}/merchant-payment`, {
          customer,
          merchant,
          amount
        });

        const txLatency = Date.now() - txStart;
        latencies.push(txLatency);
        metrics.successfulTransactions++;
        metrics.minLatency = Math.min(metrics.minLatency, txLatency);
        metrics.maxLatency = Math.max(metrics.maxLatency, txLatency);

        if ((i + 1) % 200 === 0) {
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

    console.log('\n📊 Merchant Payment Load Test Results:');
    console.log(`Total: ${metrics.totalTransactions}`);
    console.log(`Success: ${metrics.successfulTransactions}`);
    console.log(`Failed: ${metrics.failedTransactions}`);
    console.log(`Duration: ${metrics.duration.toFixed(2)}s`);
    console.log(`TPS: ${metrics.tps.toFixed(2)}`);
    console.log(`Avg Latency: ${metrics.avgLatency.toFixed(0)}ms`);
    console.log(`P95 Latency: ${metrics.p95Latency.toFixed(0)}ms`);
    console.log(`P99 Latency: ${metrics.p99Latency.toFixed(0)}ms`);

    // Generate report
    ReportGenerator.generateLoadTestReport([metrics], 'tests/reports/merchant-load-test.html');

    // Assertions
    expect(metrics.successfulTransactions).toBeGreaterThan(TARGET_TRANSACTIONS * 0.95);
    expect(metrics.avgLatency).toBeLessThan(5000);
  });
});
