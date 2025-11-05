# Kulu-Formance Demo - Testing Guide

## 🧪 Automated E2E Testing with Playwright

This project includes comprehensive end-to-end tests using Playwright to verify the Kulu digital wallet demo functionality and Formance API integration.

---

## 📋 Test Coverage

### 1. **UI Tests** (`kulu-demo.spec.ts`)
- ✅ Kulu branding and visual elements
- ✅ User selection and switching
- ✅ Balance display and updates
- ✅ P2P transfer form validation
- ✅ P2P transfer execution
- ✅ Transaction history display
- ✅ Tab navigation
- ✅ Responsive design (mobile-friendly)
- ✅ Kulu brand color verification
- ✅ Error handling

### 2. **API Integration Tests** (`formance-api.spec.ts`)
- ✅ Formance API connectivity
- ✅ Ledger information retrieval
- ✅ Account balance queries
- ✅ Transaction creation (P2P)
- ✅ Multi-posting transactions
- ✅ Balance calculations
- ✅ Transaction metadata
- ✅ Concurrent transactions
- ✅ Immutable ledger verification

---

## 🚀 Running Tests

### Prerequisites

1. **Formance Stack Running**
   ```bash
   cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/stack
   docker-compose up -d
   ```

2. **Sample Data Created**
   ```bash
   # Create Kulu ledger
   curl -X POST http://localhost/api/ledger/v2/kulu

   # Add test users
   curl -X POST http://localhost/api/ledger/v2/kulu/transactions \
     -H "Content-Type: application/json" \
     -d '{
       "postings": [
         {"source": "world", "destination": "users:alice", "amount": 100000, "asset": "USD/2"},
         {"source": "world", "destination": "users:bob", "amount": 500000, "asset": "USD/2"},
         {"source": "world", "destination": "users:charlie", "amount": 300000, "asset": "USD/2"}
       ]
     }'
   ```

### Test Commands

```bash
cd /Users/eric/Documents/Kulu/Code/claude/formance_ai/kulu-demo/frontend

# Run all tests (headless)
npm test

# Run tests with UI (interactive mode)
npm run test:ui

# Run tests in headed mode (see browser)
npm run test:headed

# View test report
npm run test:report
```

---

## 📊 Test Scripts

Configured in `package.json`:

```json
{
  "scripts": {
    "test": "playwright test",
    "test:ui": "playwright test --ui",
    "test:headed": "playwright test --headed",
    "test:report": "playwright show-report"
  }
}
```

---

## 🎯 Test Scenarios

### Scenario 1: Complete P2P Transfer Flow

**Test:** `should perform P2P transfer successfully`

1. Select Alice as sender
2. Get initial balance
3. Fill transfer form (recipient: Bob, amount: $50)
4. Submit transfer
5. Verify balance decreased by amount + fee
6. Verify transaction appears in history

**Expected Result:** ✅ Balance decreases, transaction visible

---

### Scenario 2: User Switching

**Test:** `should switch between users and show different balances`

1. Select Alice
2. Record balance
3. Switch to Bob
4. Record balance
5. Compare balances

**Expected Result:** ✅ Different balances for different users

---

### Scenario 3: API Transaction Creation

**Test:** `should create a P2P transaction via API`

1. Create transaction with 2 postings (transfer + fee)
2. Verify response status
3. Check transaction ID
4. Validate postings array

**Expected Result:** ✅ Transaction created with correct structure

---

### Scenario 4: Balance Calculation

**Test:** `should calculate correct balance after transaction`

1. Get initial balance
2. Create transaction
3. Get new balance
4. Verify: new balance = initial balance - amount

**Expected Result:** ✅ Accurate balance calculation

---

## 🐛 Troubleshooting

### Issue: Tests fail with "ERR_CONNECTION_REFUSED"

**Solution:** Ensure dev server is running
```bash
# In a separate terminal
npm run dev
```

Or let Playwright start it automatically (configured in `playwright.config.ts`).

---

### Issue: "Cannot read properties of undefined"

**Solution:** Ensure Formance stack is running and sample data exists
```bash
# Check Formance
curl http://localhost/api/ledger/_info

# Check ledger exists
curl http://localhost/api/ledger/v2/kulu/_info
```

---

### Issue: Tests timeout

**Solution:** Increase timeout in `playwright.config.ts`
```typescript
use: {
  timeout: 30000, // 30 seconds per test
}
```

---

## 📝 Test Configuration

**File:** `playwright.config.ts`

```typescript
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

---

## 🎨 Visual Testing

### Brand Color Verification

**Test:** `should use Kulu brand colors`

Verifies that the header uses Kulu medium blue (#133E94).

```typescript
const headerBg = await header.evaluate((el) => {
  return window.getComputedStyle(el).backgroundColor;
});

// Should be rgb(19, 62, 148)
expect(headerBg).toContain('rgb(19, 62, 148)');
```

---

### Responsive Design Testing

**Test:** `should be responsive and mobile-friendly`

Tests mobile viewport (375x667):
- Header visible
- Balance card visible
- Transfer form accessible

---

## 📊 Expected Test Results

### Total Tests: 27

**API Tests:** 12
- ✅ 7 passing (connectivity, queries, simple transactions)
- ⚠️ 5 may fail initially (need proper setup)

**UI Tests:** 15
- ✅ All should pass with proper setup

---

## 🔍 Debugging Failed Tests

### View Screenshots
Failed test screenshots are saved to:
```
test-results/{test-name}/test-failed-*.png
```

### View Trace
```bash
npx playwright show-trace test-results/{test-name}/trace.zip
```

### Run Single Test
```bash
npx playwright test -g "should perform P2P transfer"
```

### Debug Mode
```bash
npx playwright test --debug
```

---

## 📈 CI/CD Integration

For continuous integration:

```yaml
# .github/workflows/test.yml
name: E2E Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: docker-compose up -d
      - run: npm test
```

---

## 🎯 Best Practices

### 1. **Keep Tests Isolated**
- Each test should be independent
- Don't rely on other tests' side effects
- Use `beforeEach` for setup

### 2. **Use Proper Selectors**
- Prefer `getByRole`, `getByText` over CSS selectors
- Use data-testid for critical elements
- Avoid fragile selectors

### 3. **Handle Async Operations**
- Use `waitForTimeout` sparingly
- Prefer `waitForSelector`, `waitForResponse`
- Set appropriate timeouts

### 4. **Clean Up**
- Reset state between tests if needed
- Don't leave side effects

---

## 📚 Resources

- **Playwright Docs:** https://playwright.dev
- **Formance API Docs:** https://docs.formance.com
- **Kulu Demo README:** `/kulu-demo/README.md`

---

## ✅ Test Checklist

Before running tests:

- [ ] Docker Desktop running
- [ ] Formance stack running (`docker-compose ps`)
- [ ] Kulu ledger created
- [ ] Sample data loaded (Alice, Bob, Charlie)
- [ ] Dev server can start (or is running)
- [ ] Playwright browsers installed

---

**Status:** ✅ Tests configured and ready
**Last Updated:** October 3, 2025
**Contact:** eric@kulu.com
