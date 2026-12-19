import { test, expect } from '@playwright/test';

test.describe('SBCMP End-to-End Workflows', () => {
  test('1. Unauthenticated redirect, admin sign in, Dashboard KPIs, and no Redis UI widget', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByRole('button', { name: /autofill/i }).click();
    await page.getByRole('button', { name: /sign in to dashboard/i }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('Smart Business & Content Management Platform')).toBeVisible();
    await expect(page.getByText('Total Businesses')).toBeVisible();

    // Redis widget must NOT appear on screen
    await expect(page.getByText(/Redis Cache/i)).toHaveCount(0);
    await page.screenshot({ path: 'testing/screenshots/e2e-dashboard.png', fullPage: true });
  });

  test('2. Full Business CRUD workflow: validate, create, verify, and delete', async ({ page }) => {
    const bizName = `E2E Biz ${Date.now()}`;

    await page.goto('/login');
    await page.getByRole('button', { name: /autofill/i }).click();
    await page.getByRole('button', { name: /sign in to dashboard/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole('link', { name: /business management/i }).click();
    await expect(page).toHaveURL(/\/businesses$/);

    await page.getByRole('button', { name: /add business/i }).click();
    await page.getByRole('button', { name: /create business/i }).click();
    await expect(page.getByText('Business name is required')).toBeVisible();

    await page.getByPlaceholder(/e\.g\. Nexus Innovations/i).fill(bizName);
    await page.getByPlaceholder(/contact@business\.com/i).fill('e2e@biztest.com');
    await page.getByPlaceholder(/\+1-555-0100/i).fill('+1-555-7777');
    await page.getByRole('button', { name: /create business/i }).click();

    await expect(page.getByText('Business created successfully!')).toBeVisible();
    await expect(page.getByText(bizName)).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    const card = page.locator('.card', { hasText: bizName });
    await card.getByRole('button', { name: /delete/i }).click();

    await expect(page.getByText('Business deleted successfully!')).toBeVisible();
  });

  test('3. Security & Profile (2FA Setup), Admin User Management, and Sign Out workflow', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /autofill/i }).click();
    await page.getByRole('button', { name: /sign in to dashboard/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // Admin Users page
    await page.getByRole('link', { name: /user management/i }).click();
    await expect(page).toHaveURL(/\/users$/);
    await expect(page.getByText('admin@sbcmp.com')).toBeVisible();

    // Security & Profile page (2FA UI)
    await page.getByRole('link', { name: /security & profile/i }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByText('Two-Factor Authentication (TOTP 2FA)')).toBeVisible();
    await page.screenshot({ path: 'testing/screenshots/e2e-security-2fa.png', fullPage: true });

    // Sign Out
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('4. Mocked API responses (route interception): graceful 500 error & empty content state', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /autofill/i }).click();
    await page.getByRole('button', { name: /sign in to dashboard/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.route('**/api/content*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          fromCache: false,
          data: { content: [], total: 0, page: 1, pages: 1 },
        }),
      });
    });

    await page.getByRole('link', { name: /content management/i }).click();
    await expect(page).toHaveURL(/\/content$/);
    await expect(page.getByText('No content items found')).toBeVisible();

    await page.route('**/api/dashboard/stats', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Simulated Server Failure' }),
      });
    });

    await page.getByRole('link', { name: /admin dashboard/i }).click();
    await expect(page.getByRole('alert')).toHaveText('Simulated Server Failure');
  });
});
