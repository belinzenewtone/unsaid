import { test, expect } from '@playwright/test';

test.describe('Landing', () => {
  test('renders the public landing', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Say what you can/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Enter anonymously/i })).toBeVisible();
  });

  test('privacy link works', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /About/i }).first().click();
    await expect(page).toHaveURL(/about/);
  });
});

test.describe('Auth', () => {
  test('signup form validates email and password', async ({ page }) => {
    await page.goto('/signup');
    await page.getByLabel(/Email/i).fill('not-an-email');
    await page.getByLabel(/Password/i).fill('short');
    await page.getByRole('button', { name: /Create account/i }).click();
    await expect(page.getByText(/valid email/i)).toBeVisible();
  });

  test('magic link page renders', async ({ page }) => {
    await page.goto('/magic-link');
    await expect(page.getByRole('heading', { name: /Email me a sign-in link/i })).toBeVisible();
  });
});

test.describe('Compose (requires auth)', () => {
  test('composer shows persona preview', async ({ page }) => {
    // Seed auth by visiting and using localStorage; in real CI we mock the API.
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.setItem('unsaid:access', 'mock');
      window.localStorage.setItem('unsaid:refresh', 'mock');
    });
    await page.goto('/compose');
    await expect(page.getByText(/Will appear as/i)).toBeVisible();
    await expect(page.getByPlaceholder(/weighing on you/i)).toBeVisible();
  });
});
