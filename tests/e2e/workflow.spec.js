import { test, expect } from '@playwright/test';
import fs from 'node:fs';

async function openWorkspace(page) {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Explore freely' })).toBeVisible();
  await page.getByRole('button', { name: 'Explore freely' }).click();
  await expect(page.locator('.nav-item').first()).toBeVisible();
}

async function navigate(page, label) {
  await page.locator('.nav-item').filter({ hasText: label }).click();
}

test('browser workflow: simulation → mechanism → evidence → Bayes → counterfactual → Monte Carlo → bundle round-trip', async ({ page }, testInfo) => {
  await openWorkspace(page);

  // 1. Scenario loading and simulation.
  await expect(page.getByRole('heading', { name: 'Conflict scenario' })).toBeVisible();
  await page.getByRole('button', { name: /Run simulation/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Simulation results' })).toBeVisible();
  await expect(page.getByText(/Outcome/).first()).toBeVisible();

  // 2. Event log is visible in the turn-by-turn decision view.
  await expect(page.getByRole('heading', { name: 'Turn-by-turn decision log' })).toBeVisible();
  await expect(page.locator('.turn-events').first()).toBeVisible();

  // 3. Candidate mechanism chain.
  await navigate(page, 'Mechanism');
  await expect(page.getByRole('heading', { name: 'Candidate mechanism chain' })).toBeVisible();
  await page.getByRole('button', { name: 'Re-extract' }).click();
  await expect(page.getByText(/Candidate mechanism chain/).first()).toBeVisible();

  // 4. Researcher-coded evidence and Bayesian evaluation.
  await navigate(page, 'Evidence');
  await expect(page.getByRole('heading', { name: /Evidence & Bayesian Process Tracing/ })).toBeVisible();
  await page.getByRole('button', { name: '+ Add evidence' }).click();
  await expect(page.getByRole('heading', { name: 'New evidence item' })).toBeVisible();
  await page.getByLabel('Title', { exact: true }).fill('E2E researcher-coded evidence');
  await page.getByLabel('Original excerpt').fill('A researcher-supplied excerpt used only as a browser test fixture.');
  await page.getByLabel('Researcher interpretation').fill('The researcher interprets this as a test fixture, not as empirical support.');
  await page.getByLabel('P(E|H)', { exact: true }).fill('0.7');
  await page.getByLabel('P(E|¬H)', { exact: true }).fill('0.3');
  await page.getByLabel('Epistemic source class').selectOption('EMPIRICAL_EVIDENCE');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E researcher-coded evidence' })).toBeVisible();

  await navigate(page, 'Bayesian');
  await expect(page.getByRole('heading', { name: /Bayesian/ }).first()).toBeVisible();
  await page.getByLabel(/Asserted: all relevant alternatives are listed/).selectOption('yes');
  await expect(page.locator('.posterior-bars')).toBeVisible();
  await expect(page.getByText(/Joint posterior|posterior/i).first()).toBeVisible();

  // 5. Counterfactual baseline and one-shot intervention.
  await navigate(page, 'Counterfactual');
  await expect(page.getByRole('heading', { name: 'Counterfactual intervention and paired simulation' })).toBeVisible();
  await page.getByRole('button', { name: '▶ Run baseline' }).click();
  await expect(page.getByText('Baseline ID')).toBeVisible();
  await page.getByLabel(/Theoretical justification/).fill('E2E fixture: force one action to exercise the branch and comparison path.');
  await page.getByRole('button', { name: '▶ Run branch' }).click();
  await expect(page.getByRole('heading', { name: '3 · Comparison' })).toBeVisible();

  // 6. Monte Carlo robustness.
  await navigate(page, 'Robustness');
  await page.getByRole('button', { name: /Run Monte Carlo/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Outcome distribution' })).toBeVisible({ timeout: 60_000 });

  // 7. Research bundle export and import round-trip.
  await navigate(page, 'Export');
  await expect(page.getByRole('heading', { name: 'Integrated research bundle' })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download research bundle (integrated)' }).click();
  const download = await downloadPromise;
  const bundlePath = testInfo.outputPath('research-bundle.json');
  await download.saveAs(bundlePath);
  const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  expect(bundle.schema).toBe('crisistrace-research-bundle/v1');
  expect(bundle.study.study_id).toMatch(/^study-/);
  expect(bundle.artifacts.run).toBeTruthy();
  expect(bundle.artifacts.evidence).toHaveLength(1);

  await page.locator('input[type="file"]').setInputFiles(bundlePath);
  await expect(page.getByRole('heading', { name: 'Simulation results' })).toBeVisible();
  await navigate(page, 'Export');
  await expect(page.getByText(bundle.study.study_id).first()).toBeVisible();
  await expect(page.getByText('Passed').first()).toBeVisible();
});
