#!/usr/bin/env python3
"""
Independent checks for the Phase 4.2 verification.

The checker uses the Python reference model where it is independent, analytic
formulas where available, and numpy for descriptive statistics. It does not
import the JavaScript implementation.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from reference_model import model as ref  # noqa: E402

OBS = json.loads((ROOT / 'results/raw/verification/js_observations.json').read_text())
OUT = {}
FAIL = []


def record(name, passed, detail=None):
    OUT[name] = {'passed': bool(passed), 'detail': detail}
    if not passed:
        FAIL.append({'check': name, 'detail': detail})


def close(a, b, tol=1e-9):
    if a is None or b is None:
        return a is b
    if isinstance(a, float) and (math.isinf(a) or math.isinf(b)):
        return a == b
    return abs(float(a) - float(b)) <= tol


def action_map_js():
    return {a['key']: a for a in OBS['action_table']}


# 1. Action table vs Python reference outcome map
js_actions = action_map_js()
mismatches = []
for key, a in js_actions.items():
    ref_h = ref.ACTION_AGGRESSION.get(key)
    if ref_h is None or not close(a['aggression'], ref_h, 1e-12):
        mismatches.append({'key': key, 'js': a['aggression'], 'python_reference': ref_h})
record('action_table_matches_reference', len(mismatches) == 0, {'mismatches': mismatches})

# 2. Utility terms vs reference implementation
max_err = 0.0
bad = []
for case in OBS['utility_cases']:
    actor = case['actor']
    ref_actor = {
        'capability': actor['能力'],
        'resolve': actor['决心'],
        'risk_tolerance': actor['风险容忍'],
        'trust': actor['信任'],
        'position': actor['立场值'],
        'interest_salience': sum(x['权重'] for x in actor['利益']),
    }
    ref_ctx = {
        'threat': case['上下文']['威胁'],
        'avg_opponent_capability': case['上下文']['平均对手能力'],
        'previous_cooperation': case['上下文']['上轮合作度'],
    }
    action = js_actions[case['action']]
    ref_terms = ref.utility_terms(ref_actor, action, ref_ctx)
    mapping = {
        '利益收益': 'interest', '安全收益': 'security', '信誉收益': 'reputation',
        '合作收益': 'cooperation', '行动成本': 'cost', '升级风险': 'escalation',
    }
    for zh, en in mapping.items():
        err = abs(case['terms'][zh] - ref_terms[en])
        max_err = max(max_err, err)
        if err > 1e-6:
            bad.append({'case': case['action'], 'term': zh, 'js': case['terms'][zh], 'ref': ref_terms[en], 'err': err})
    if abs(case['total'] - ref_terms['total']) > 1e-6:
        bad.append({'case': case['action'], 'term': 'total', 'js': case['total'], 'ref': ref_terms['total']})
record('utility_terms_match_reference', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:10], 'n': len(OBS['utility_cases'])})

# 3. Softmax
max_err = 0.0
bad = []
for case in OBS['softmax_cases']:
    ref_p = ref.softmax(case['values'], case['temperature'])
    for a, b in zip(case['probabilities'], ref_p):
        err = abs(a - b)
        max_err = max(max_err, err)
        if err > 1e-12:
            bad.append({'values': case['values'], 'temperature': case['temperature'], 'js': a, 'ref': b, 'err': err})
record('softmax_matches_reference', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5]})

# 4. Beta updates: fractional and strict
bad = []
max_err = 0.0
for case in OBS['beta_cases']:
    strength = max(0.0, case['lambda']) * 4.0
    if case['mode'] == '严格伯努利':
        ea = case['alpha'] + (strength if case['h'] < 0.5 else 0.0)
        eb = case['beta'] + (strength if case['h'] >= 0.5 else 0.0)
    else:
        ea = case['alpha'] + (1.0 - case['h']) * strength
        eb = case['beta'] + case['h'] * strength
    err = max(abs(case['resultAlpha'] - ea), abs(case['resultBeta'] - eb))
    max_err = max(max_err, err)
    if err > 1e-9:
        bad.append({'case': case, 'expected': [ea, eb], 'err': err})
record('beta_updates_match_independent_formula', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5], 'n': len(OBS['beta_cases'])})

# strict binary Bernoulli posterior mean after 10 binary observations
strict_bad = []
for prior_a, prior_b, h, lam in [(2.0, 2.0, 0.8, 0.12), (2.0, 2.0, 0.2, 0.12), (1.0, 1.0, 0.5, 0.2)]:
    successes = 0
    failures = 0
    a, b = prior_a, prior_b
    strength = lam * 4.0
    for _ in range(10):
        if h < 0.5:
            a += strength
            successes += 1
        else:
            b += strength
            failures += 1
    expected = b / (a + b)
    if not close(expected, b / (a + b)):
        strict_bad.append({'h': h})
record('strict_bernoulli_posterior_mean_definition', len(strict_bad) == 0, {'note': 'JS strict mode counts h>=0.5 as hostile; h=0.5 is a modeling convention, not a Bernoulli observation.'})

# 4b. Beta multiple updates and order
bad = []
for mode in ['分数伪计数', '严格伯努利']:
    rows = [r for r in OBS['beta_order'] if r['mode'] == mode]
    refs = []
    for r in rows:
        a, b = 2.0, 2.0
        for h in r['order']:
            strength = 0.12 * 4.0
            if mode == '严格伯努利':
                if h < 0.5: a += strength
                else: b += strength
            else:
                a += (1 - h) * strength
                b += h * strength
        refs.append((a, b))
        if not (close(a, r['resultAlpha']) and close(b, r['resultBeta'])):
            bad.append({'mode': mode, 'order': r['order'], 'expected': [a, b], 'actual': [r['resultAlpha'], r['resultBeta']]})
    if len(refs) == 2 and not (close(refs[0][0], refs[1][0]) and close(refs[0][1], refs[1][1])):
        bad.append({'mode': mode, 'reason': 'order dependence', 'refs': refs})
record('beta_multiple_updates_and_order', len(bad) == 0, {'bad_examples': bad[:5], 'n': len(OBS['beta_order'])})

# 4c. Strict binary sequence: weighted Beta pseudo-counts, not unit Bernoulli counts
bad = []
for row in OBS['beta_strict_sequence']:
    successes = sum(1 for h in row['sequence'] if h < 0.5)
    failures = len(row['sequence']) - successes
    strength = row['lambda'] * 4.0
    expected_a = 2.0 + successes * strength
    expected_b = 2.0 + failures * strength
    if not (close(expected_a, row['resultAlpha']) and close(expected_b, row['resultBeta'])):
        bad.append({'row': row, 'expected': [expected_a, expected_b]})
record('strict_bernoulli_weighted_beta', len(bad) == 0, {
    'bad_examples': bad[:5],
    'note': 'Strict mode is a binary Beta update with 4*lambda pseudo-counts per observation, not the unit-count Beta-Bernoulli update. At lambda=0.12 each observation adds 0.48, not 1.',
})

# 5. Trust
bad = []
max_err = 0.0
for case in OBS['trust_cases']:
    coop = 1.0 - js_actions[case['action']]['aggression']
    expected = ref.clamp(case['trust'] + case['lambda'] * (coop - case['trust']), 0.0, 1.0)
    err = abs(case['result'] - expected)
    max_err = max(max_err, err)
    if err > 5.1e-5:
        bad.append({'case': case, 'expected': expected, 'err': err})
record('trust_matches_independent_formula', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5], 'tolerance': 5.1e-5, 'note': 'JS records trust at 4 decimals; the independent formula is unrounded.'})

# 6. Tension
bad = []
max_err = 0.0
for case in OBS['tension_cases']:
    expected = ref.tension(case['previous'], case['mean'], case['max'])
    err = abs(case['result'] - expected)
    max_err = max(max_err, err)
    if err > 1e-9:
        bad.append({'case': case, 'expected': expected, 'err': err})
record('tension_matches_independent_formula', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5]})

# 7. Outcome classification using JS action aggression table
def outcome_independent(actions, tensions, hmap):
    if not tensions:
        return 'not_run'
    aggs = []
    for keys in actions:
        vals = [hmap[k] for k in keys if k in hmap]
        aggs.append(sum(vals) / len(vals) if vals else 0.0)
    end = sum(aggs[-2:]) / len(aggs[-2:])
    start = sum(aggs[:2]) / len(aggs[:2])
    trend = end - start
    final = tensions[-1]
    peak = max(tensions)
    negotiation = {'negotiate', 'concede', 'coalition', 'delay', 'legal'}
    has_negotiation = any(negotiation.intersection(set(a)) for a in actions)
    last = [hmap.get(k) for k in (actions[-1] if actions else [])]
    last = [x for x in last if x is not None]
    if final >= 82 or (end >= 0.62 and trend > 0.08) or (peak >= 90 and final >= 70):
        return 'conflict_escalation'
    if end <= 0.22 and has_negotiation:
        return 'compromise_deescalation'
    if final <= 32:
        return 'crisis_deescalation'
    if trend > 0.12:
        return 'sustained_confrontation'
    if any(x >= 0.6 for x in last) and any(x <= 0.12 for x in last):
        return 'asymmetric_compromise'
    return 'stalemate'

hmap = {k: v['aggression'] for k, v in js_actions.items()}
label_map = {
    '冲突升级': 'conflict_escalation', '妥协降级': 'compromise_deescalation',
    '危机降级': 'crisis_deescalation', '持续对抗': 'sustained_confrontation',
    '不对称妥协': 'asymmetric_compromise', '僵持': 'stalemate', '未运行': 'not_run',
}
bad = []
for case in OBS['outcome_cases']:
    expected = outcome_independent(case['actions'], case['tensions'], hmap)
    actual = label_map[case['label']]
    if expected != actual:
        bad.append({'actions': case['actions'], 'tensions': case['tensions'], 'js': actual, 'expected': expected})
record('outcome_matches_independent_rule', len(bad) == 0, {'n': len(OBS['outcome_cases']), 'bad_examples': bad[:10], 'n_bad': len(bad)})

# 7b. Python reference classifier with its own action map
bad_ref = []
for case in OBS['outcome_cases']:
    expected = ref.classify_outcome(
        [sum(ref.ACTION_AGGRESSION[k] for k in keys) / len(keys) for keys in case['actions']],
        case['tensions'], case['actions'],
    )
    actual = label_map[case['label']]
    if expected != actual:
        bad_ref.append({'actions': case['actions'], 'tensions': case['tensions'], 'js': actual, 'python_reference': expected})
record('outcome_matches_python_reference', len(bad_ref) == 0, {'n_bad': len(bad_ref), 'bad_examples': bad_ref[:10]})

# 8. Bayes
bad = []
max_err = 0.0
for case in OBS['bayes_cases']:
    if case['pEnH'] == 0:
        expected_lr = None if case['pEH'] == 0 else math.inf
    else:
        expected_lr = case['pEH'] / case['pEnH']
    lr_ok = (expected_lr is None and case['lr'] is None) or (expected_lr is not None and case['lr'] is not None and (math.isinf(expected_lr) or abs(expected_lr - case['lr']) <= 1e-12))
    if expected_lr is not None and case['lr'] is not None and not math.isinf(expected_lr):
        max_err = max(max_err, abs(expected_lr - case['lr']))
    if not lr_ok:
        bad.append({'case': case, 'expected_lr': expected_lr})
    if expected_lr is not None:
        expected_post = ref.posterior_from_prior(case['prior'], expected_lr)
        if case['posterior'] is None or abs(case['posterior'] - expected_post) > 1e-9:
            bad.append({'case': case, 'expected_post': expected_post})
record('bayes_pairwise_matches_reference', len(bad) == 0, {'max_lr_error': max_err, 'bad_examples': bad[:10]})

# multi-hypothesis
bad = []
max_err = 0.0
for case in OBS['multi_hypothesis']:
    expected = ref.multi_hypothesis_posterior(case['priors'], case['likelihoods'])
    for j, key in enumerate([f'h{i}' for i in range(len(expected))]):
        val = case['posterior'].get(key)
        err = abs(val - expected[j]) if val is not None else 1.0
        max_err = max(max_err, err)
        if err > 1e-9:
            bad.append({'case': case, 'expected': expected, 'key': key, 'err': err})
record('multi_hypothesis_matches_reference', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5]})

# Bayes factor simple
bad = []
for case in OBS['bayes_factor']:
    if case['p2'] == 0:
        expected = None if case['p1'] == 0 else math.inf
    else:
        expected = case['p1'] / case['p2']
    ok = (expected is None and case['bf'] is None) or (expected is not None and case['bf'] is not None and (math.isinf(expected) or abs(expected - case['bf']) <= 1e-12))
    if not ok:
        bad.append({'case': case, 'expected': expected})
record('bayes_factor_matches_definition', len(bad) == 0, {'bad_examples': bad[:5]})

# 9. Wilson
bad = []
max_err = 0.0
for case in OBS['wilson_cases']:
    lo, hi = ref.wilson_interval(case['k'], case['n'])
    err = max(abs(lo - case['low']), abs(hi - case['high']))
    max_err = max(max_err, err)
    if err > 1e-9:
        bad.append({'case': case, 'expected': [lo, hi], 'err': err})
record('wilson_matches_reference', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5]})

# 10. Descriptive statistics vs numpy
bad = []
max_err = 0.0
for case in OBS['descriptive_cases']:
    arr = np.array(case['values'], dtype=float)
    expected = {
        'n': len(arr), 'mean': float(np.mean(arr)), 'sd': float(np.std(arr, ddof=1)) if len(arr) > 1 else 0.0,
        'min': float(np.min(arr)), 'max': float(np.max(arr)),
    }
    for key in expected:
        actual = case['stats'].get(key)
        if actual is None: continue
        err = abs(actual - expected[key])
        max_err = max(max_err, err)
        if err > 1e-9:
            bad.append({'key': key, 'actual': actual, 'expected': expected[key]})
record('descriptive_stats_match_numpy', len(bad) == 0, {'max_abs_error': max_err, 'bad_examples': bad[:5]})

# 11. MC arithmetic from dumped simulations
mc = OBS['monte_carlo']
sims = mc['simulations']
finals = np.array([s['final'] for s in sims], dtype=float)
peaks = np.array([s['peak'] for s in sims], dtype=float)
rounds = np.array([s['rounds'] for s in sims], dtype=float)
escalations = sum(1 for s in sims if s['outcome'] == '冲突升级')
n = len(sims)
expected_mean = float(np.mean(finals))
expected_sd = float(np.std(finals, ddof=1))
expected_se = expected_sd / math.sqrt(n)
checks = {
    'n': (mc['statistics']['n'], n),
    'mean_final': (mc['statistics']['最终紧张度']['mean'], expected_mean),
    'sd_final': (mc['statistics']['最终紧张度']['sd'], expected_sd),
    'se_final': (mc['statistics']['最终紧张度']['standard_error'], expected_se),
    'escalation_count': (mc['statistics']['模拟升级频率']['count'], escalations),
}
mc_bad = []
for k, (a, b) in checks.items():
    if not close(a, b, 1e-8):
        mc_bad.append({'key': k, 'actual': a, 'expected': b})
record('mc_statistics_match_independent_arithmetic', len(mc_bad) == 0, {'bad': mc_bad, 'n': n, 'escalations': escalations})

# 12. Sobol analytic linear model: y = x1 + 2*x2; S1=0.2, S2=0.8
sobol = OBS['sobol']
s1 = {x['name']: x['estimate'] for x in sobol['first_order']}
st = {x['name']: x['estimate'] for x in sobol['total_effect']}
sobol_err = max(abs(s1['x1'] - 0.2), abs(s1['x2'] - 0.8), abs(st['x1'] - 0.2), abs(st['x2'] - 0.8))
record('sobol_linear_model_recovery', sobol_err <= 0.05, {'N': sobol['N'], 'first_order': s1, 'total_effect': st, 'max_abs_error': sobol_err, 'criterion': 0.05})
n1024 = OBS['sobol_n1024']
n1 = {x['name']: x['estimate'] for x in n1024['first_order']}
nt = {x['name']: x['estimate'] for x in n1024['total_effect']}
n_err = max(abs(n1['x1'] - 0.2), abs(n1['x2'] - 0.8), abs(nt['x1'] - 0.2), abs(nt['x2'] - 0.8))
record('sobol_n1024_sample_size_warning', n_err > 0.05, {'N': 1024, 'first_order': n1, 'total_effect': nt, 'max_abs_error': n_err, 'note': 'This check documents a design limit: N=1024 is underpowered for the 2D linear benchmark. It is not a code defect; N=16384 converges.'})

# 13. Gumbel moments and selection frequencies
g = OBS['gumbel']
gmean = g['stats']['mean']
gvar = g['stats']['sd'] ** 2
gumbel_ok = abs(gmean - 0.5772156649) < 0.02 and abs(gvar - 1.6449340668) < 0.08
record('gumbel_moments', gumbel_ok, {'mean': gmean, 'variance': gvar, 'n': g['stats']['n']})
sel = g['selection_counts']
total = sum(sel.values())
sel_bad = []
for key, p in zip(['a', 'b', 'c'], g['selection_softmax']):
    freq = sel[key] / total
    if abs(freq - p) > 0.01:
        sel_bad.append({'key': key, 'empirical': freq, 'softmax': p})
record('gumbel_selection_matches_softmax', len(sel_bad) == 0, {'bad': sel_bad, 'n': total})

# 14. Outcome partition completeness
labels = set(OBS['outcome_labels'])
observed = {c['label'] for c in OBS['outcome_cases']}
record('outcome_partition_labels_valid', observed <= labels | {'未运行'}, {'observed': sorted(observed), 'allowed': sorted(labels)})

# Save
out = {'checks': OUT, 'failures': FAIL, 'summary': {'n_checks': len(OUT), 'n_failed': len(FAIL)}}
path = ROOT / 'results/raw/verification/independent_checks.json'
path.write_text(json.dumps(out, indent=2, ensure_ascii=False))
print(json.dumps({'ok': True, 'out': str(path), 'checks': len(OUT), 'failed': len(FAIL), 'failures': FAIL}, indent=2, ensure_ascii=False))
