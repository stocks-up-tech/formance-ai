// HTML report generator with Chart.js visualization
import fs from 'fs';
import path from 'path';

export interface LoadTestMetrics {
  testName: string;
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
  duration: number;
  tps: number;
  avgLatency: number;
  minLatency: number;
  maxLatency: number;
  p95Latency: number;
  p99Latency: number;
}

export interface EdgeTestResult {
  testName: string;
  scenario: string;
  passed: boolean;
  expectedBalance: number;
  actualBalance: number;
  difference: number;
  message?: string;
}

export interface BalanceDifference {
  account: string;
  expected: number;
  actual: number;
  diff: number;
}

export class ReportGenerator {
  static generateLoadTestReport(metrics: LoadTestMetrics[], outputPath: string): void {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kulu Load Test Report</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #f5f5f5;
      padding: 2rem;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    h1 {
      color: #0A2360;
      margin-bottom: 0.5rem;
      font-size: 2rem;
    }
    .timestamp {
      color: #666;
      margin-bottom: 2rem;
      font-size: 0.9rem;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .metric-card {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .metric-label {
      color: #666;
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 0.5rem;
    }
    .metric-value {
      color: #133E94;
      font-size: 2rem;
      font-weight: 700;
    }
    .metric-unit {
      color: #666;
      font-size: 1rem;
      margin-left: 0.25rem;
    }
    .chart-container {
      background: white;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin-bottom: 2rem;
      height: 400px;
    }
    .test-details {
      background: white;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      text-align: left;
      padding: 1rem;
      border-bottom: 1px solid #eee;
    }
    th {
      background: #f8f9fa;
      color: #133E94;
      font-weight: 600;
    }
    .success { color: #28a745; }
    .warning { color: #ffc107; }
    .danger { color: #dc3545; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🚀 Kulu Load Test Report</h1>
    <div class="timestamp">Generated on ${new Date().toLocaleString()}</div>

    <div class="summary">
      <div class="metric-card">
        <div class="metric-label">Total Transactions</div>
        <div class="metric-value">${metrics.reduce((sum, m) => sum + m.totalTransactions, 0).toLocaleString()}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Success Rate</div>
        <div class="metric-value">
          ${((metrics.reduce((sum, m) => sum + m.successfulTransactions, 0) / metrics.reduce((sum, m) => sum + m.totalTransactions, 0)) * 100).toFixed(2)}<span class="metric-unit">%</span>
        </div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Avg TPS</div>
        <div class="metric-value">${(metrics.reduce((sum, m) => sum + m.tps, 0) / metrics.length).toFixed(2)}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Avg Latency</div>
        <div class="metric-value">${(metrics.reduce((sum, m) => sum + m.avgLatency, 0) / metrics.length).toFixed(0)}<span class="metric-unit">ms</span></div>
      </div>
    </div>

    <div class="chart-container">
      <canvas id="tpsChart"></canvas>
    </div>

    <div class="chart-container">
      <canvas id="latencyChart"></canvas>
    </div>

    <div class="test-details">
      <h2 style="margin-bottom: 1.5rem; color: #0A2360;">Test Details</h2>
      <table>
        <thead>
          <tr>
            <th>Test Name</th>
            <th>Total</th>
            <th>Success</th>
            <th>Failed</th>
            <th>Duration (s)</th>
            <th>TPS</th>
            <th>Avg Latency (ms)</th>
            <th>P95 (ms)</th>
            <th>P99 (ms)</th>
          </tr>
        </thead>
        <tbody>
          ${metrics.map(m => `
            <tr>
              <td><strong>${m.testName}</strong></td>
              <td>${m.totalTransactions}</td>
              <td class="success">${m.successfulTransactions}</td>
              <td class="${m.failedTransactions > 0 ? 'danger' : ''}">${m.failedTransactions}</td>
              <td>${m.duration.toFixed(2)}</td>
              <td>${m.tps.toFixed(2)}</td>
              <td>${m.avgLatency.toFixed(0)}</td>
              <td>${m.p95Latency.toFixed(0)}</td>
              <td>${m.p99Latency.toFixed(0)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>

  <script>
    const tpsCtx = document.getElementById('tpsChart').getContext('2d');
    new Chart(tpsCtx, {
      type: 'bar',
      data: {
        labels: ${JSON.stringify(metrics.map(m => m.testName))},
        datasets: [{
          label: 'Transactions Per Second',
          data: ${JSON.stringify(metrics.map(m => m.tps))},
          backgroundColor: '#58AFEB',
          borderColor: '#133E94',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'TPS' } }
        },
        plugins: {
          title: { display: true, text: 'Transactions Per Second by Test' }
        }
      }
    });

    const latencyCtx = document.getElementById('latencyChart').getContext('2d');
    new Chart(latencyCtx, {
      type: 'line',
      data: {
        labels: ${JSON.stringify(metrics.map(m => m.testName))},
        datasets: [
          {
            label: 'Average',
            data: ${JSON.stringify(metrics.map(m => m.avgLatency))},
            borderColor: '#58AFEB',
            backgroundColor: 'rgba(88, 175, 235, 0.1)',
            tension: 0.4
          },
          {
            label: 'P95',
            data: ${JSON.stringify(metrics.map(m => m.p95Latency))},
            borderColor: '#133E94',
            backgroundColor: 'rgba(19, 62, 148, 0.1)',
            tension: 0.4
          },
          {
            label: 'P99',
            data: ${JSON.stringify(metrics.map(m => m.p99Latency))},
            borderColor: '#0A2360',
            backgroundColor: 'rgba(10, 35, 96, 0.1)',
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Latency (ms)' } }
        },
        plugins: {
          title: { display: true, text: 'Latency Distribution' }
        }
      }
    });
  </script>
</body>
</html>
    `;

    fs.writeFileSync(outputPath, html);
    console.log(`✅ Load test report generated: ${outputPath}`);
  }

  static generateEdgeTestReport(results: EdgeTestResult[], balanceDiffs: BalanceDifference[], outputPath: string): void {
    const passedTests = results.filter(r => r.passed).length;
    const totalTests = results.length;
    const successRate = (passedTests / totalTests * 100).toFixed(2);

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kulu Edge Case Test Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #f5f5f5;
      padding: 2rem;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    h1 {
      color: #0A2360;
      margin-bottom: 0.5rem;
      font-size: 2rem;
    }
    .timestamp {
      color: #666;
      margin-bottom: 2rem;
      font-size: 0.9rem;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .metric-card {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .metric-label {
      color: #666;
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 0.5rem;
    }
    .metric-value {
      color: #133E94;
      font-size: 2rem;
      font-weight: 700;
    }
    .metric-unit {
      color: #666;
      font-size: 1rem;
      margin-left: 0.25rem;
    }
    .test-results, .balance-check {
      background: white;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin-bottom: 2rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      text-align: left;
      padding: 1rem;
      border-bottom: 1px solid #eee;
    }
    th {
      background: #f8f9fa;
      color: #133E94;
      font-weight: 600;
    }
    .passed { color: #28a745; font-weight: 600; }
    .failed { color: #dc3545; font-weight: 600; }
    .status-icon { font-size: 1.2rem; margin-right: 0.5rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔬 Kulu Edge Case Test Report</h1>
    <div class="timestamp">Generated on ${new Date().toLocaleString()}</div>

    <div class="summary">
      <div class="metric-card">
        <div class="metric-label">Total Tests</div>
        <div class="metric-value">${totalTests}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Passed</div>
        <div class="metric-value passed">${passedTests}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Failed</div>
        <div class="metric-value ${totalTests - passedTests > 0 ? 'failed' : ''}">${totalTests - passedTests}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Success Rate</div>
        <div class="metric-value">${successRate}<span class="metric-unit">%</span></div>
      </div>
    </div>

    <div class="test-results">
      <h2 style="margin-bottom: 1.5rem; color: #0A2360;">Test Results</h2>
      <table>
        <thead>
          <tr>
            <th>Test</th>
            <th>Scenario</th>
            <th>Status</th>
            <th>Expected Balance</th>
            <th>Actual Balance</th>
            <th>Difference</th>
            <th>Message</th>
          </tr>
        </thead>
        <tbody>
          ${results.map(r => `
            <tr>
              <td><strong>${r.testName}</strong></td>
              <td>${r.scenario}</td>
              <td class="${r.passed ? 'passed' : 'failed'}">
                <span class="status-icon">${r.passed ? '✅' : '❌'}</span>
                ${r.passed ? 'PASS' : 'FAIL'}
              </td>
              <td>${r.expectedBalance.toLocaleString('fr-FR')} GNF</td>
              <td>${r.actualBalance.toLocaleString('fr-FR')} GNF</td>
              <td class="${r.difference !== 0 ? 'failed' : ''}">${r.difference.toLocaleString('fr-FR')} GNF</td>
              <td>${r.message || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    ${balanceDiffs.length > 0 ? `
    <div class="balance-check">
      <h2 style="margin-bottom: 1.5rem; color: #0A2360;">Balance Reconciliation Issues</h2>
      <table>
        <thead>
          <tr>
            <th>Account</th>
            <th>Expected</th>
            <th>Actual</th>
            <th>Difference</th>
          </tr>
        </thead>
        <tbody>
          ${balanceDiffs.map(d => `
            <tr>
              <td><strong>${d.account}</strong></td>
              <td>${d.expected.toLocaleString('fr-FR')} GNF</td>
              <td>${d.actual.toLocaleString('fr-FR')} GNF</td>
              <td class="failed">${d.diff.toLocaleString('fr-FR')} GNF</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ` : `
    <div class="balance-check">
      <h2 style="margin-bottom: 1.5rem; color: #0A2360;">Balance Reconciliation</h2>
      <p class="passed" style="font-size: 1.2rem;">
        <span class="status-icon">✅</span>
        All account balances match expected values!
      </p>
    </div>
    `}
  </div>
</body>
</html>
    `;

    fs.writeFileSync(outputPath, html);
    console.log(`✅ Edge test report generated: ${outputPath}`);
  }
}
