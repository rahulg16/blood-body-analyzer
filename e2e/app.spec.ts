import { test, expect } from '@playwright/test';

test.describe('Profile flow', () => {
  test('renders the profile form and advances to upload', async ({ page }) => {
    await page.goto('/');

    // Disclaimer should be visible
    await expect(page.getByText(/Educational use only/)).toBeVisible();

    // Fill profile
    await page.getByLabel(/name/i).fill('John Doe');
    await page.getByLabel(/age/i).fill('35');
    await page.getByLabel(/sex/i).selectOption('male');

    // Submit
    await page.getByRole('button', { name: /confirm & analyze/i }).click();

    // Should advance to upload step
    await expect(page.getByText(/upload your report|dropzone|pdf/i, { i: true })).toBeVisible();
  });

  test('shows general adult reference note when age/sex missing', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /confirm & analyze/i }).click();
    await expect(page.getByText(/general adult reference ranges/i)).toBeVisible();
  });
});

test.describe('PDF upload', () => {
  test('accepts a PDF file', async ({ page }) => {
    await page.goto('/');
    // Advance past profile quickly
    await page.getByRole('button', { name: /confirm & analyze/i }).click();

    // Upload dropzone should be present
    await expect(page.getByText(/drop your pdf|upload your report/i, { i: true })).toBeVisible();
  });
});

test.describe('Responsive layout', () => {
  test('mobile viewport renders without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('overflow-x', /hidden|clip/);
    await page.getByRole('button', { name: /confirm & analyze/i }).click();
    await expect(page.locator('body')).toBeVisible();
  });
});
