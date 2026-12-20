import { test, expect } from '@playwright/test';

const PDF_PATH = 'e2e/report.pdf';

async function fillProfileAndSubmit(page: any, selectSex = true) {
  await page.getByLabel(/name/i).fill('John Doe');
  await page.getByLabel(/age/i).fill('35');
  if (selectSex) {
    await page.getByRole('textbox', { name: 'Sex (optional)' }).click();
    await page.getByRole('option', { name: 'Male', exact: true }).click();
  }
  await page.getByRole('button', { name: /confirm & analyze/i }).click();
}

async function uploadPDF(page: any, path: string) {
  const fileInput = page.locator('input[type=file]');
  await fileInput.setInputFiles(path);
}

test.describe('Full E2E journey — profile → upload → review → results', () => {
  test('complete flow: profile → upload PDF → review → results → body map → history', async ({ page }) => {
    // ── Step 1: Profile ──
    await page.goto('/');
    await expect(page.getByText(/Educational use only/)).toBeVisible();

    await fillProfileAndSubmit(page);

    // Should advance to upload step
    await expect(page.getByText(/upload your blood report pdf/i, { i: true })).toBeVisible();

    // ── Step 2: Upload PDF ──
    await uploadPDF(page, PDF_PATH);

    // Should advance to review step after parsing (banner text)
    await expect(page.getByText(/we read your report automatically/i, { i: true })).toBeVisible();

    // ── Step 3: Review ──
    // Should see extracted marker rows in a table
    await expect(page.locator('table tbody tr')).toHaveCount(13);

    // Click confirm & analyze
    await page.getByRole('button', { name: /confirm & analyze/i }).click();

    // ── Step 4: Results ──
    // Wait for analysis to complete - badge counts should be visible
    const resultCounts = page.getByText(/\d+ (good|borderline|needs attention|concerning)/i);
    await expect(resultCounts.first()).toBeVisible({ timeout: 10000 });

    // ── Step 5: Body map ──
    // The 3D body map should render (canvas)
    await expect(page.locator('canvas')).toBeVisible();

    // ── Step 6: History / Saved reports ──
    // Click "Saved reports" in header
    await page.getByRole('button', { name: /saved reports/i }).click();

    // Should see history modal with "Saved reports" title
    await expect(page.getByText(/saved reports/i, { i: true })).toBeVisible();

    // Close modal with Escape
    await page.keyboard.press('Escape');
  });

  test('PDF upload → review → confirm → results end-to-end (mobile)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/');
    await fillProfileAndSubmit(page);

    // Upload PDF on mobile
    await uploadPDF(page, PDF_PATH);

    // Should advance to review on mobile
    await expect(page.getByText(/we read your report automatically/i, { i: true })).toBeVisible();

    // Confirm & analyze
    await page.getByRole('button', { name: /confirm & analyze/i }).click();

    // Should see results on mobile
    const resultCounts = page.getByText(/\d+ (good|borderline|needs attention|concerning)/i);
    await expect(resultCounts.first()).toBeVisible({ timeout: 10000 });
  });

  test('invalid PDF shows error message', async ({ page }) => {
    await page.goto('/');
    await fillProfileAndSubmit(page);

    // Upload a non-PDF file
    const fileInput = page.locator('input[type=file]');
    await fileInput.setInputFiles({
      name: 'not-a-pdf.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('this is not a pdf'),
    });

    // Should show an error
    await expect(page.getByText(/only pdf files are accepted|invalid pdf/i, { i: true })).toBeVisible();
  });
});
