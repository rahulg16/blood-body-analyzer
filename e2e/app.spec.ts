import { test, expect } from '@playwright/test';

test.describe('Profile flow', () => {
  test('renders the profile form and advances to upload', async ({ page }) => {
    await page.goto('/');

    // Disclaimer should be visible
    await expect(page.getByText(/Educational use only/)).toBeVisible();

    // Fill profile
    await page.getByLabel(/name/i).fill('John Doe');
    await page.getByLabel(/age/i).fill('35');

    // Select sex via Mantine Select: click the textbox input to open listbox, then click exact option
    await page.getByRole('textbox', { name: 'Sex (optional)' }).click();
    await page.getByRole('option', { name: 'Male', exact: true }).click();

    // Submit
    await page.getByRole('button', { name: /confirm & analyze/i }).click();

    // Should advance to upload step
    await expect(page.getByText(/upload your blood report pdf/i, { i: true })).toBeVisible();
  });

  test('shows general adult reference note when age/sex missing', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /confirm & analyze/i }).click();
    await expect(page.getByText(/general adult reference ranges/i)).toBeVisible();
  });
});

test.describe('PDF upload', () => {
  test('shows dropzone UI', async ({ page }) => {
    await page.goto('/');
    // Advance past profile quickly
    await page.getByLabel(/name/i).fill('John Doe');
    await page.getByLabel(/age/i).fill('35');
    await page.getByRole('button', { name: /confirm & analyze/i }).click();

    // Upload dropzone should be present
    await expect(page.getByText(/upload your blood report pdf/i, { i: true })).toBeVisible();
  });
});

test.describe('Responsive layout', () => {
  test('mobile viewport renders without errors', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await expect(page.getByText(/Educational use only/)).toBeVisible();
    await page.getByRole('button', { name: /confirm & analyze/i }).click();
    await expect(page.getByText(/upload your blood report pdf/i, { i: true })).toBeVisible();
  });
});
