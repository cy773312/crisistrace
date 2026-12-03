#!/usr/bin/env python3
import json, math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
d=json.loads((ROOT/'results/raw/verification/counterfactual_checks.json').read_text())
base=d['baseline']['record']; branch=d['branch']['record']; metrics=d['comparison']['指标']
errors=[]

def mean(xs): return sum(xs)/len(xs) if xs else None
def close(a,b,tol=1e-9):
    if a is None or b is None: return a is b
    return abs(float(a)-float(b))<=tol

# final/peak/rounds
if not close(metrics['最终紧张度']['基线'], base['结局']['最终紧张度']): errors.append('final baseline')
if not close(metrics['最终紧张度']['分支'], branch['结局']['最终紧张度']): errors.append('final branch')
if not close(metrics['最终紧张度']['差值'], branch['结局']['最终紧张度']-base['结局']['最终紧张度']): errors.append('final diff')
if not close(metrics['峰值紧张度']['差值'], branch['结局']['峰值紧张度']-base['结局']['峰值紧张度']): errors.append('peak diff')
if metrics['回合数']['基线'] != len(base['回合']) or metrics['回合数']['分支'] != len(branch['回合']): errors.append('rounds')

# mean aggression and escalation share
mb=mean([r['攻击性']['平均'] for r in base['回合']]); ma=mean([r['攻击性']['平均'] for r in branch['回合']])
if not close(metrics['平均攻击性']['基线'], mb): errors.append('mean aggression baseline')
if not close(metrics['平均攻击性']['分支'], ma): errors.append('mean aggression branch')
if not close(metrics['平均攻击性']['差值'], ma-mb): errors.append('mean aggression diff')
eb=sum(1 for r in base['回合'] if r['攻击性']['最高']>=0.62 and r['攻击性']['平均']>=0.5)/len(base['回合'])
ea=sum(1 for r in branch['回合'] if r['攻击性']['最高']>=0.62 and r['攻击性']['平均']>=0.5)/len(branch['回合'])
if not close(metrics['升级回合比例']['基线'], eb): errors.append('escalation share baseline')
if not close(metrics['升级回合比例']['分支'], ea): errors.append('escalation share branch')
if not close(metrics['升级回合比例']['差值'], ea-eb): errors.append('escalation share diff')

# action differences
common=min(len(base['回合']),len(branch['回合']))
total=0; diff=0
for i in range(common):
    bm={a['行为体id']:a['行动'] for a in branch['回合'][i]['动作']}
    for a in base['回合'][i]['动作']:
        total+=1
        if bm.get(a['行为体id'])!=a['行动']: diff+=1
if metrics['行动差异']['总决策数']!=total or metrics['行动差异']['差异数']!=diff: errors.append('action differences')
if not close(metrics['行动差异']['差异比例'], diff/total if total else None): errors.append('action difference share')

# final trust mean absolute difference
def final_map(rec): return {a['id']:a for a in rec['行为体终态']}
bm=final_map(base); am=final_map(branch)
diffs=[abs(am[k]['最终信任']-bm[k]['最终信任']) for k in bm if k in am]
if diffs:
    if not close(metrics['最终信任平均绝对差'], mean(diffs)): errors.append('trust diff')
# outcome change
if metrics['结局类型']['是否变化'] != (base['结局']['标签'] != branch['结局']['标签']): errors.append('outcome change')
# invalid branch
inv=d['invalid_branch']
if inv['comparable'] is not False: errors.append('invalid branch not blocked')
if inv['prefix_check'] and inv['prefix_check'].get('一致') is not False: errors.append('invalid prefix not flagged')

out={'ok': not errors, 'errors': errors, 'baseline_n': len(base['回合']), 'branch_n': len(branch['回合']), 'action_diff': diff, 'action_total': total}
(R0 := ROOT/'results/raw/verification/counterfactual_independent.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))
