import { test, expect } from '@playwright/test';

test('browser UI runs v2 and reproduces the Cuban seed-31016 selected run', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore freely' }).click();
  await expect(page.locator('.nav-item').first()).toBeVisible();

  // The shipped browser application must select the v2 model before rendering.
  await expect(page.locator('.app')).toHaveAttribute(
    'data-model-version',
    'crisistrace-model/v2.0.0-prng',
  );

  const seed = page.getByLabel('Random seed').first();
  await seed.fill('31016');
  await page.getByRole('button', { name: /Run simulation/ }).first().click();

  await expect(page.getByRole('heading', { name: 'Simulation results' })).toBeVisible();
  await expect(page.getByText('Asymmetric compromise').first()).toBeVisible();
  await expect(page.getByText('57.92').first()).toBeVisible();
});
