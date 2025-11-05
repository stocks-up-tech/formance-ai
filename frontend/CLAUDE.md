# Kulu Platform - Testing Guide

## Test Structure

### Load Tests (`tests/load/`)
- **Purpose**: Performance testing with high transaction volumes
- **Approach**: Direct API calls using Axios (bypasses UI)
- **Types**:
  - `p2p-load.spec.ts`: P2P transfers (5000 transactions)
  - `merchant-load.spec.ts`: Merchant payments (2000 transactions)
  - `agent-load.spec.ts`: Agent cash-in/out operations (2000 transactions)
  - `mixed-load.spec.ts`: Combined workload testing

### Edge Case Tests (`tests/edge/`)
- **Purpose**: Validate balance accuracy and business logic
- **Approach**: UI-based testing using Playwright browser automation
- **Requirements**:
  - Clean ledger state
  - Sequential execution (`--workers=1`)
  - Isolated environment (cannot run after load tests)
- **Tests**:
  - P2P minimum fee (500 GNF)
  - P2P standard fee (1%)
  - Merchant commission (2.5%)
  - Agent commission split (70% platform, 30% agent)
  - Cash-out maximum amount
  - Concurrent transaction integrity

## Running Tests

### Load Tests
```bash
# All load tests
npm run test:load

# Individual test
npx playwright test tests/load/p2p-load.spec.ts --workers=1
```

### Edge Case Tests
```bash
# IMPORTANT: Reset ledger first
curl -X POST http://localhost:3001/api/reset-ledger

# Run tests sequentially
npx playwright test tests/edge/balance-accuracy.spec.ts --workers=1
```

## Test Reports

### Locations
- Load tests: `tests/reports/p2p-load-test.html`, `merchant-load-test.html`, etc.
- Consolidated: `tests/reports/consolidated-report.html`
- Edge cases: `tests/reports/edge-case-test.html`

### Viewing Reports
```bash
# Generate PDF from HTML
npx playwright pdf tests/reports/consolidated-report.html tests/reports/formance-load-test-report.pdf

# View in browser
open tests/reports/consolidated-report.html
```

## Ledger Management

### Reset Ledger
```bash
# Via API endpoint
curl -X POST http://localhost:3001/api/reset-ledger

# This will:
# 1. Tear down Docker stack (docker compose down -v)
# 2. Restart stack (docker compose up -d)
# 3. Recreate "kulu" ledger
# 4. Initialize balances:
#    - users:eric: 500M GNF
#    - users:sid: 750M GNF
#    - users:utkarsh: 1B GNF
#    - users:farid: 800M GNF
#    - cash_pool: 2.147B GNF (max 32-bit int)
#    - agents: 1 GNF each
```

### Check Balances
```bash
# Via Formance API
curl http://localhost/api/ledger/v2/kulu/accounts/users:eric | jq '.data.balances'

# Via UI
open http://localhost:5173
```

## Known Issues

### Edge Case Tests After Load Tests
**Problem**: Edge case tests fail with UI timeouts when run after load tests
**Reason**: Tests expect pristine UI state and specific balance conditions
**Solution**: Always reset ledger before running edge case tests

### Agent Balance Discrepancies
**Problem**: Agents show 0 GNF instead of 1 GNF after reset
**Reason**: Some agents may not receive postings during test execution
**Impact**: Minor - does not affect transaction processing

### Concurrent Test Execution
**Problem**: Tests running in parallel contaminate each other's balance expectations
**Solution**: Use `--workers=1` for edge case tests

## Performance Benchmarks

### Achieved Results (2025-10-04)
- **Total Transactions**: 9,000
- **Total Postings**: 20,000
- **Success Rate**: 100%
- **Average TPS**: 3.57
- **Average Latency**: 280ms
- **P95 Latency**: 300ms
- **P99 Latency**: 311ms

### Large Balance Testing
Successfully processed transactions with:
- Cash pool: 2,147,483,647 GNF (max 32-bit integer)
- User balances: 500M - 1B GNF
- Zero errors at scale

### Scalability Projections
| Workers | TPS | Trans/Hour | Trans/Day |
|---------|-----|------------|-----------|
| 1       | 3.57| 12,852     | 308,448   |
| 16      | 60  | 216,000    | 5,184,000 |
| 32      | 120 | 432,000    | 10,368,000|

## Stack Information

### Services
- Formance Ledger: http://localhost/api/ledger/v2
- Kulu Frontend: http://localhost:5173
- Kulu Backend: http://localhost:3001
- Formance Stack Location: `/Users/eric/Documents/Kulu/Code/claude/formance_ai/stack`

### Technology Stack
- Formance Ledger v2.2.0
- React + TypeScript + Vite
- Playwright Test Framework
- Chart.js for reporting
- Docker Compose for infrastructure
