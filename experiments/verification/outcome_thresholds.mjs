#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 导入 = (p) => import(path.join(根, 'src', p));
const { 行动库 } = await 导入('decision/actionSpace.js');
const { 判定结局, 默认结局阈值 } = await 导入('dynamics/outcome.js');

const rnd = (() => { let s = 20261205 >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
const 动作 = Object.fromEntries(行动库.map((a) => [a.key, a.aggression]));
function 轨迹(actions, tensions) {
  return tensions.map((tension, i) => {
    const vals = actions[i].map((k) => 动作[k]);
    return {
      回合: i + 1,
      紧张度: tension,
      攻击性: { 平均: vals.reduce((a, b) => a + b, 0) / vals.length, 最高: Math.max(...vals), 最低: Math.min(...vals) },
      动作: actions[i].map((k, j) => ({ 行为体id: `a${j}`, 行动: k, 攻击性: 动作[k] })),
    };
  });
}
const cases = [];
for (let i = 0; i < 5000; i += 1) {
  const n = 1 + Math.floor(rnd() * 10);
  const actors = 2 + Math.floor(rnd() * 4);
  const actions = Array.from({ length: n }, () => Array.from({ length: actors }, () => 行动库[Math.floor(rnd() * 行动库.length)].key));
  const tensions = Array.from({ length: n }, () => rnd() * 100);
  cases.push({ actions, tensions, label: 判定结局(轨迹(actions, tensions), tensions[tensions.length - 1]) });
}

const variants = {
  escalation_final_low: { 冲突升级最终紧张度: 78 },
  escalation_final_high: { 冲突升级最终紧张度: 86 },
  escalation_end_low: { 冲突升级末端平均: 0.56 },
  escalation_end_high: { 冲突升级末端平均: 0.68 },
  escalation_trend_low: { 冲突升级趋势: 0.04 },
  escalation_trend_high: { 冲突升级趋势: 0.12 },
  escalation_peak_low: { 冲突升级峰值: 85 },
  escalation_peak_high: { 冲突升级峰值: 95 },
  peak_final_low: { 冲突升级峰值最终: 65 },
  peak_final_high: { 冲突升级峰值最终: 75 },
  compromise_end_low: { 妥协降级末端平均: 0.16 },
  compromise_end_high: { 妥协降级末端平均: 0.28 },
  crisis_final_low: { 危机降级最终紧张度: 26 },
  crisis_final_high: { 危机降级最终紧张度: 38 },
  sustained_trend_low: { 持续对抗趋势: 0.06 },
  sustained_trend_high: { 持续对抗趋势: 0.18 },
  hard_low: { 强硬方攻击性: 0.5 },
  hard_high: { 强硬方攻击性: 0.7 },
  concession_low: { 让步方攻击性: 0.06 },
  concession_high: { 让步方攻击性: 0.18 },
};
const transitions = {};
for (const [name, patch] of Object.entries(variants)) {
  const thresholds = { ...默认结局阈值, ...patch };
  const counts = {};
  let changed = 0;
  for (const c of cases) {
    const label = 判定结局(轨迹(c.actions, c.tensions), c.tensions[c.tensions.length - 1], thresholds);
    if (label !== c.label) {
      changed += 1;
      const key = `${c.label}->${label}`;
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  transitions[name] = { patch, changed, rate: changed / cases.length, transitions: counts };
}

const 边界 = [
  { label: 'final=81.99', actions: [['signal'], ['signal']], tensions: [10, 81.99] },
  { label: 'final=82', actions: [['signal'], ['signal']], tensions: [10, 82] },
  { label: 'end=0.22; negotiate', actions: [['negotiate'], ['negotiate']], tensions: [40, 30] },
  { label: 'end=0.2201; negotiate', actions: [['signal'], ['signal']], tensions: [40, 30] },
  { label: 'final=31.99', actions: [['signal'], ['signal']], tensions: [50, 31.99] },
  { label: 'final=32', actions: [['signal'], ['signal']], tensions: [50, 32] },
  { label: 'peak=90 final=70', actions: [['full'], ['full']], tensions: [90, 70] },
  { label: 'peak=89.99 final=70', actions: [['full'], ['full']], tensions: [89.99, 70] },
].map((c) => ({ ...c, actual: 判定结局(轨迹(c.actions, c.tensions), c.tensions[c.tensions.length - 1]) }));

const out = process.argv[2];
if (!out) throw new Error('Provide output path');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  generated_at: new Date().toISOString(),
  n_cases: cases.length,
  default_labels: cases.reduce((m, c) => { m[c.label] = (m[c.label] || 0) + 1; return m; }, {}),
  thresholds: 默认结局阈值,
  variants: transitions,
  boundary_cases: 边界,
}, null, 2));
console.log(JSON.stringify({ ok: true, out, cases: cases.length, variants: Object.keys(transitions).length }, null, 2));
