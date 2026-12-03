import { chromium } from '@playwright/test';

const base = process.env.CRISISTRACE_URL || 'http://127.0.0.1:5174/';
const tabs = [
  'Scenario', 'Actors', 'Simulation', 'Mechanism', 'Evidence',
  'Bayesian', 'Robustness', 'Counterfactual', 'Uncertainty', 'Export', 'Help',
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(base, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Explore freely' }).click();
await page.locator('.nav-item').first().waitFor();

const findings = [];
async function scan(label) {
  await page.locator('details').evaluateAll((els) => els.forEach((el) => { el.open = true; }));
  const text = await page.locator('body').innerText();
  const lines = text.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  for (const line of lines) {
    if (/[㐀-鿿]/.test(line)) findings.push({ tab: label, line: line.slice(0, 220) });
  }
  const attrs = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('option, input, textarea, button, select, [title], [aria-label], [placeholder]')) {
      for (const name of ['title', 'aria-label', 'placeholder']) {
        const v = el.getAttribute?.(name);
        if (v && /[㐀-鿿]/.test(v)) out.push(`${el.tagName.toLowerCase()}[${name}]=${v}`);
      }
      if (el.tagName === 'OPTION' && /[㐀-鿿]/.test(el.textContent || '')) out.push(`option(text)=${el.textContent}`);
    }
    return out;
  });
  for (const line of attrs) findings.push({ tab: label, line: line.slice(0, 220) });
}

for (const tab of tabs) {
  await page.locator(`.nav-item:has(.nav-title:text-is("${tab}"))`).click();
  await page.waitForTimeout(250);
  await scan(tab);
}

// Run the first simulation, then rescan the analytical tabs that depend on a run.
await page.locator('.nav-item:has(.nav-title:text-is("Scenario"))').click();
await page.getByRole('button', { name: /Run simulation/ }).first().click();
await page.getByRole('heading', { name: 'Simulation results' }).waitFor();
for (const tab of ['Simulation', 'Mechanism', 'Export']) {
  await page.locator(`.nav-item:has(.nav-title:text-is("${tab}"))`).click();
  await page.waitForTimeout(250);
  await scan(`${tab} (after run)`);
}

const unique = [...new Map(findings.map((f) => [`${f.tab}|${f.line}`, f])).values()];
console.log(JSON.stringify({ base, count: unique.length, findings: unique }, null, 2));
await browser.close();
