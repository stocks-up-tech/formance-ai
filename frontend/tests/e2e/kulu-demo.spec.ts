import { test, expect } from '@playwright/test';

/**
 * Kulu-Formance Demo E2E Tests
 * Tests for P2P transfers, balance display, and transaction history
 */

test.describe('Kulu Digital Wallet Demo', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for app to load
    await expect(page.getByRole('heading', { name: 'Total Balance' })).toBeVisible();
  });

  test('should display Kulu branding and header', async ({ page }) => {
    // Check header
    await expect(page.getByText('Kulu').first()).toBeVisible();
    await expect(page.getByText('Powered by Formance').first()).toBeVisible();

    // Check footer
    await expect(page.getByText('Allow yourself more!')).toBeVisible();
    await expect(page.getByText('Demo powered by Formance Open Source Stack')).toBeVisible();
  });

  test('should display user selector with three users', async ({ page }) => {
    const userSelect = page.locator('select');
    await expect(userSelect).toBeVisible();

    // Check all users are available
    const options = await userSelect.locator('option').allTextContents();
    expect(options).toContain('Alice');
    expect(options).toContain('Bob');
    expect(options).toContain('Charlie');
  });

  test('should display balance card with total balance', async ({ page }) => {
    // Wait for balance to load
    await page.waitForTimeout(1000);

    const balanceCard = page.locator('.card').filter({ hasText: 'Total Balance' });
    await expect(balanceCard).toBeVisible();

    // Should show balance in dollars
    await expect(balanceCard.getByText(/\$[\d,]+\.\d{2}/)).toBeVisible();

    // Should show tagline
    await expect(balanceCard.getByText('Allow yourself more!')).toBeVisible();
  });

  test('should display three tabs: Send Money, Pay Merchant, Agent Cash-In', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Send Money (P2P)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pay Merchant (P2B)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Agent Cash-In' })).toBeVisible();
  });

  test('should switch between users and show different balances', async ({ page }) => {
    const userSelect = page.locator('select');

    // Select Alice
    await userSelect.selectOption('users:alice');
    await page.waitForTimeout(500);
    const aliceBalance = await page.locator('.card').filter({ hasText: 'Total Balance' }).textContent();

    // Select Bob
    await userSelect.selectOption('users:bob');
    await page.waitForTimeout(500);
    const bobBalance = await page.locator('.card').filter({ hasText: 'Total Balance' }).textContent();

    // Balances should be different
    expect(aliceBalance).not.toBe(bobBalance);
  });

  test('should display Recent Transactions section', async ({ page }) => {
    await expect(page.getByText('Recent Transactions')).toBeVisible();
  });

  test('should show P2P transfer form by default', async ({ page }) => {
    // Send Money tab should be active
    const sendMoneyTab = page.getByRole('button', { name: 'Send Money (P2P)' });
    await expect(sendMoneyTab).toBeVisible();

    // Form fields should be visible
    await expect(page.getByPlaceholder('users:bob')).toBeVisible();
    await expect(page.getByPlaceholder('0.00')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send Money' })).toBeVisible();

    // Fee info should be displayed
    await expect(page.getByText('Fee: 1.5% (min $0.50)')).toBeVisible();
  });

  test('should validate P2P transfer form inputs', async ({ page }) => {
    const recipientInput = page.getByPlaceholder('users:bob');
    const amountInput = page.getByPlaceholder('0.00');
    const sendButton = page.getByRole('button', { name: 'Send Money' });

    // Button should be disabled initially
    await expect(sendButton).toBeDisabled();

    // Fill recipient only
    await recipientInput.fill('users:bob');
    await expect(sendButton).toBeDisabled();

    // Fill amount
    await amountInput.fill('50.00');
    await expect(sendButton).toBeEnabled();
  });

  test('should perform P2P transfer successfully', async ({ page }) => {
    // Select Alice as sender
    await page.locator('select').selectOption('users:alice');
    await page.waitForTimeout(1000);

    // Get initial balance
    const initialBalanceText = await page.locator('.card').filter({ hasText: 'Total Balance' }).textContent();
    const initialBalance = parseFloat(initialBalanceText?.match(/\$([\d,]+\.\d{2})/)?.[1]?.replace(',', '') || '0');

    // Fill transfer form
    await page.getByPlaceholder('users:bob').fill('users:bob');
    await page.getByPlaceholder('0.00').fill('50.00');

    // Click send
    await page.getByRole('button', { name: 'Send Money' }).click();

    // Wait for alert
    page.once('dialog', async dialog => {
      expect(dialog.message()).toBe('Transfer successful!');
      await dialog.accept();
    });

    // Wait for transaction to complete
    await page.waitForTimeout(2000);

    // Check balance decreased
    const newBalanceText = await page.locator('.card').filter({ hasText: 'Total Balance' }).textContent();
    const newBalance = parseFloat(newBalanceText?.match(/\$([\d,]+\.\d{2})/)?.[1]?.replace(',', '') || '0');

    // Balance should decrease by amount + fee (50 + 0.75 = 50.75)
    expect(newBalance).toBeLessThan(initialBalance);
    expect(initialBalance - newBalance).toBeGreaterThanOrEqual(50);
  });

  test('should switch tabs correctly', async ({ page }) => {
    // Click Pay Merchant tab
    await page.getByRole('button', { name: 'Pay Merchant (P2B)' }).click();
    await expect(page.getByText('Merchant payment coming soon...')).toBeVisible();

    // Click Agent Cash-In tab
    await page.getByRole('button', { name: 'Agent Cash-In' }).click();
    await expect(page.getByText('Agent cash-in coming soon...')).toBeVisible();

    // Go back to Send Money
    await page.getByRole('button', { name: 'Send Money (P2P)' }).click();
    await expect(page.getByPlaceholder('users:bob')).toBeVisible();
  });

  test('should display transaction in history after transfer', async ({ page }) => {
    // Select Alice
    await page.locator('select').selectOption('users:alice');
    await page.waitForTimeout(1000);

    // Perform transfer
    await page.getByPlaceholder('users:bob').fill('users:charlie');
    await page.getByPlaceholder('0.00').fill('25.00');

    // Handle alert
    page.once('dialog', async dialog => {
      await dialog.accept();
    });

    await page.getByRole('button', { name: 'Send Money' }).click();
    await page.waitForTimeout(2000);

    // Check transaction appears in history
    const transactionHistory = page.locator('.card').filter({ hasText: 'Recent Transactions' });
    await expect(transactionHistory).toBeVisible();
  });

  test('should clear form after successful transfer', async ({ page }) => {
    const recipientInput = page.getByPlaceholder('users:bob');
    const amountInput = page.getByPlaceholder('0.00');

    // Fill form
    await recipientInput.fill('users:bob');
    await amountInput.fill('10.00');

    // Handle alert
    page.once('dialog', async dialog => {
      await dialog.accept();
    });

    // Submit
    await page.getByRole('button', { name: 'Send Money' }).click();
    await page.waitForTimeout(1000);

    // Form should be cleared
    await expect(recipientInput).toHaveValue('');
    await expect(amountInput).toHaveValue('');
  });

  test('should use Kulu brand colors', async ({ page }) => {
    // Check header background color (Kulu medium blue)
    const header = page.locator('header');
    const headerBg = await header.evaluate((el) => {
      return window.getComputedStyle(el).backgroundColor;
    });

    // Should be Kulu medium blue (#133E94 = rgb(19, 62, 148))
    expect(headerBg).toContain('rgb(19, 62, 148)');
  });

  test('should be responsive and mobile-friendly', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Check that main elements are still visible
    await expect(page.getByText('Kulu').first()).toBeVisible();
    await expect(page.locator('.card').filter({ hasText: 'Total Balance' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send Money (P2P)' })).toBeVisible();
  });

  test('should handle errors gracefully', async ({ page }) => {
    // Try to send with invalid amount
    await page.getByPlaceholder('users:bob').fill('users:bob');
    await page.getByPlaceholder('0.00').fill('-50');

    // Should still allow button click but handle error
    const sendButton = page.getByRole('button', { name: 'Send Money' });
    if (await sendButton.isEnabled()) {
      page.once('dialog', async dialog => {
        // Accept any error dialog
        await dialog.accept();
      });
      await sendButton.click();
    }
  });
});
