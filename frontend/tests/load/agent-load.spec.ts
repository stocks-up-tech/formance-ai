import { test, expect } from '@playwright/test';
import axios from 'axios';
import { randomUser, randomProvince, randomAmount } from '../utils/test-data';
import type { LoadTestMetrics } from '../utils/report-generator';
import { ReportGenerator } from '../utils/report-generator';

const API_BASE_URL = 'http://localhost:3001/api';

test.describe('Agent Cash Operations Load Test', () => {
  const TARGET_CASHIN = 1000;
  const TARGET_CASHOUT = 1000;

  const cashinMetrics: LoadTestMetrics = {
    testName: 'Agent Cash-In Load Test',
    totalTransactions: TARGET_CASHIN,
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

  const cashoutMetrics: LoadTestMetrics = {
    testName: 'Agent Cash-Out Load Test',
    totalTransactions: TARGET_CASHOUT,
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

  const cashinLatencies: number[] = [];
  const cashoutLatencies: number[] = [];

  test.beforeAll(async () => {
    console.log(`🚀 Starting Agent Cash-In Load Test (API Direct) - Target: ${TARGET_CASHIN} transactions`);
  });

  test('should handle 1000 cash-in transactions via API', async () => {
    const startTime = Date.now();

    for (let i = 0; i < TARGET_CASHIN; i++) {
      const txStart = Date.now();

      try {
        const user = randomUser();
        const province = randomProvince();
        const amount = randomAmount(10000, 500000);
        const agent = `agents:${province.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}`;

        await axios.post(`${API_BASE_URL}/agent-cashin`, {
          agent,
          user,
          amount
        });

        const txLatency = Date.now() - txStart;
        cashinLatencies.push(txLatency);
        cashinMetrics.successfulTransactions++;
        cashinMetrics.minLatency = Math.min(cashinMetrics.minLatency, txLatency);
        cashinMetrics.maxLatency = Math.max(cashinMetrics.maxLatency, txLatency);

        if ((i + 1) % 100 === 0) {
          console.log(`✅ Completed ${i + 1}/${TARGET_CASHIN} cash-in transactions`);
        }
      } catch (error) {
        cashinMetrics.failedTransactions++;
        console.error(`❌ Cash-in transaction ${i + 1} failed:`, error);
      }
    }

    const endTime = Date.now();
    cashinMetrics.duration = (endTime - startTime) / 1000;
    cashinMetrics.tps = cashinMetrics.successfulTransactions / cashinMetrics.duration;
    cashinMetrics.avgLatency = cashinLatencies.reduce((sum, l) => sum + l, 0) / cashinLatencies.length;

    // Calculate percentiles
    const sortedLatencies = cashinLatencies.sort((a, b) => a - b);
    cashinMetrics.p95Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.95)];
    cashinMetrics.p99Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.99)];

    console.log('\n📊 Cash-In Load Test Results:');
    console.log(`Total: ${cashinMetrics.totalTransactions}`);
    console.log(`Success: ${cashinMetrics.successfulTransactions}`);
    console.log(`Failed: ${cashinMetrics.failedTransactions}`);
    console.log(`Duration: ${cashinMetrics.duration.toFixed(2)}s`);
    console.log(`TPS: ${cashinMetrics.tps.toFixed(2)}`);
    console.log(`Avg Latency: ${cashinMetrics.avgLatency.toFixed(0)}ms`);
    console.log(`P95 Latency: ${cashinMetrics.p95Latency.toFixed(0)}ms`);
    console.log(`P99 Latency: ${cashinMetrics.p99Latency.toFixed(0)}ms`);

    // Assertions
    expect(cashinMetrics.successfulTransactions).toBeGreaterThan(TARGET_CASHIN * 0.95);
    expect(cashinMetrics.avgLatency).toBeLessThan(5000);
  });

  test('should handle 1000 cash-out transactions via API', async () => {
    const startTime = Date.now();

    for (let i = 0; i < TARGET_CASHOUT; i++) {
      const txStart = Date.now();

      try {
        const user = randomUser();
        const province = randomProvince();
        const amount = randomAmount(5000, 100000);
        const agent = `agents:${province.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}`;

        await axios.post(`${API_BASE_URL}/agent-cashout`, {
          agent,
          user,
          amount
        });

        const txLatency = Date.now() - txStart;
        cashoutLatencies.push(txLatency);
        cashoutMetrics.successfulTransactions++;
        cashoutMetrics.minLatency = Math.min(cashoutMetrics.minLatency, txLatency);
        cashoutMetrics.maxLatency = Math.max(cashoutMetrics.maxLatency, txLatency);

        if ((i + 1) % 100 === 0) {
          console.log(`✅ Completed ${i + 1}/${TARGET_CASHOUT} cash-out transactions`);
        }
      } catch (error) {
        cashoutMetrics.failedTransactions++;
        console.error(`❌ Cash-out transaction ${i + 1} failed:`, error);
      }
    }

    const endTime = Date.now();
    cashoutMetrics.duration = (endTime - startTime) / 1000;
    cashoutMetrics.tps = cashoutMetrics.successfulTransactions / cashoutMetrics.duration;
    cashoutMetrics.avgLatency = cashoutLatencies.reduce((sum, l) => sum + l, 0) / cashoutLatencies.length;

    // Calculate percentiles
    const sortedLatencies = cashoutLatencies.sort((a, b) => a - b);
    cashoutMetrics.p95Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.95)];
    cashoutMetrics.p99Latency = sortedLatencies[Math.floor(sortedLatencies.length * 0.99)];

    console.log('\n📊 Cash-Out Load Test Results:');
    console.log(`Total: ${cashoutMetrics.totalTransactions}`);
    console.log(`Success: ${cashoutMetrics.successfulTransactions}`);
    console.log(`Failed: ${cashoutMetrics.failedTransactions}`);
    console.log(`Duration: ${cashoutMetrics.duration.toFixed(2)}s`);
    console.log(`TPS: ${cashoutMetrics.tps.toFixed(2)}`);
    console.log(`Avg Latency: ${cashoutMetrics.avgLatency.toFixed(0)}ms`);
    console.log(`P95 Latency: ${cashoutMetrics.p95Latency.toFixed(0)}ms`);
    console.log(`P99 Latency: ${cashoutMetrics.p99Latency.toFixed(0)}ms`);

    // Generate combined report
    ReportGenerator.generateLoadTestReport(
      [cashinMetrics, cashoutMetrics],
      'tests/reports/agent-load-test.html'
    );

    // Assertions
    expect(cashoutMetrics.successfulTransactions).toBeGreaterThan(TARGET_CASHOUT * 0.95);
    expect(cashoutMetrics.avgLatency).toBeLessThan(5000);
  });
});
