#!/usr/bin/env node
/**
 * Capture real CrisisTrace screenshots for the Cuban worked example.
 * Requires a running dev server at http://localhost:5173.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const demo = JSON.parse(fs.readFileSync(path.join(根, 'cases', 'cuban_missile_crisis', 'case_demo.json'), 'utf8'));
const selectedSeed = String(demo.design.selected_seed);
const 输出 = path.join(根, 'figures', 'case_cuban');
fs.mkdirSync(输出, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
const explore = page.getByRole('button', { name: /Explore freely/i });
if (await explore.count()) {
  await explore.click();
  await page.waitForTimeout(700);
}

async function 截图(name) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(输出, name), fullPage: false });
  console.log('saved', name);
}

async function 导航(label) {
  const item = page.locator('.nav-item', { hasText: label }).first();
  await item.click();
  await page.waitForTimeout(400);
}

await 截图('01_scenario.png');

await 导航('Simulation');
const seedInput = page.locator('input[aria-label="Random seed"]').first();
await seedInput.fill(selectedSeed);
await page.getByRole('button', { name: /Run simulation/i }).first().click();
await page.waitForTimeout(1500);
await 截图('02_simulation.png');

await 导航('Mechanism');
await page.waitForTimeout(800);
await 截图('03_mechanism.png');

await 导航('Export');
await page.locator('input[type=file]').setInputFiles(path.join(根, 'cases', 'cuban_missile_crisis', 'case_record.json'));
await page.waitForTimeout(1500);

await 导航('Evidence');
await page.waitForTimeout(600);
await 截图('04_evidence.png');

await 导航('Bayesian');
await page.waitForTimeout(600);
await 截图('05_bayesian_case.png');

await browser.close();
