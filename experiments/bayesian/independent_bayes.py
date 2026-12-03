#!/usr/bin/env python3
"""Independent Bayesian reference checks for Phase 4.5.

This module deliberately does not import the JavaScript implementation. It
recomputes the joint posterior, pairwise posterior, Bayes factor, posterior
odds, multi-evidence product, dependency block, and sensitivity endpoints from
the case file using only Python's standard library.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CASES = ROOT / "benchmarks" / "bayesian_cases" / "cases.json"
OUT = ROOT / "results" / "raw" / "bayesian" / "independent_reference.json"


def is_prob(x: float) -> bool:
    return isinstance(x, (int, float)) and math.isfinite(x) and 0 <= x <= 1


def joint(hypotheses, likelihoods):
    if len(hypotheses) < 2:
        return {"status": "blocked", "reason": "fewer than two hypotheses"}
    priors = [h["prior"] for h in hypotheses]
    if any(not is_prob(p) for p in priors):
        return {"status": "error", "reason": "invalid prior"}
    if abs(sum(priors) - 1) > 1e-6:
        return {"status": "error", "reason": "priors do not sum to 1"}
    relations = {h.get("relation", "unspecified") for h in hypotheses}
    sets = {h.get("set_id", "default") for h in hypotheses}
    if len(sets) > 1:
        return {"status": "blocked", "reason": "mixed set_id"}
    if "unspecified" in relations:
        return {"status": "blocked", "reason": "unspecified relation"}
    if "conditional" in relations:
        return {"status": "blocked", "reason": "conditional hypothesis"}
    if "compatible" in relations:
        return {"status": "pairwise_only", "reason": "compatible hypotheses"}
    exhaustive = {h.get("exhaustive") for h in hypotheses}
    if False in exhaustive:
        return {"status": "blocked", "reason": "explicitly non-exhaustive"}
    if True not in exhaustive:
        if any(not h.get("ack", False) for h in hypotheses):
            return {"status": "error", "reason": "exhaustiveness not acknowledged"}
        status = "relative_conditional"
    else:
        status = "normalized_joint"
    weights = []
    for h in hypotheses:
        p = h["prior"]
        l = likelihoods.get(h["id"])
        if not is_prob(l):
            return {"status": "error", "reason": f"invalid likelihood for {h['id']}"}
        weights.append((h["id"], p, l))
    if all(w[2] == 0 for w in weights):
        return {"status": "error", "reason": "zero normalization"}
    def log_prob(x):
        return -math.inf if x == 0 else math.log(x)

    log_weights = [log_prob(p) + log_prob(l) for _, p, l in weights]
    m = max(log_weights)
    total = sum(math.exp(x - m) for x in log_weights if x > -math.inf)
    if not math.isfinite(m) or total <= 0:
        return {"status": "error", "reason": "zero normalization"}
    log_marginal = m + math.log(total)
    posterior = {
        hid: (0.0 if lw == -math.inf else math.exp(lw - log_marginal))
        for (hid, _, _), lw in zip(weights, log_weights)
    }
    return {
        "status": status,
        "posterior": posterior,
        "marginal_likelihood": math.exp(log_marginal),
        "log_marginal_likelihood": log_marginal,
    }


def pairwise(case):
    prior = case["prior"]
    l1 = case["pEgivenH"]
    l0 = case["pEgivenNotH"]
    if not (0 < prior < 1):
        return {"status": "error", "reason": "prior outside (0,1)"}
    if not is_prob(l1) or not is_prob(l0):
        return {"status": "error", "reason": "invalid likelihood"}
    if l1 == 0 and l0 == 0:
        return {"status": "error", "reason": "both likelihoods zero"}
    lr = math.inf if l0 == 0 else l1 / l0
    repetitions = int(case.get("repetitions", 1))
    if repetitions > 1:
        lr = lr ** repetitions
    if case.get("second"):
        l1b = case["second"]["pEgivenH"]
        l0b = case["second"]["pEgivenNotH"]
        if not is_prob(l1b) or not is_prob(l0b):
            return {"status": "error", "reason": "invalid second likelihood"}
        if l1b == 0 and l0b == 0:
            return {"status": "error", "reason": "both second likelihoods zero"}
        lrb = math.inf if l0b == 0 else l1b / l0b
        if math.isinf(lr) or math.isinf(lrb):
            lr = math.inf
        else:
            lr = lr * lrb
    bf = lr
    prior_odds = prior / (1 - prior)
    post_odds = math.inf if math.isinf(lr) else prior_odds * lr
    posterior = 1.0 if math.isinf(post_odds) else post_odds / (1 + post_odds)
    return {
        "status": "ok",
        "prior_odds": prior_odds,
        "likelihood_ratio": lr,
        "bayes_factor": bf,
        "posterior_odds": post_odds,
        "posterior": posterior,
    }


def multi(case):
    hypotheses = case["hypotheses"]
    evidence = case["evidence"]
    allow = bool(case.get("allow_independence"))
    if any(not is_prob(h["prior"]) for h in hypotheses):
        return {"status": "error", "reason": "invalid prior"}
    if abs(sum(h["prior"] for h in hypotheses) - 1) > 1e-6:
        return {"status": "error", "reason": "priors do not sum to 1"}
    for e in evidence:
        status = e.get("independence", {}).get("status", "unknown")
        if status == "unknown":
            return {"status": "blocked", "reason": "unknown independence"}
        if status == "dependent_unmodeled":
            return {"status": "blocked", "reason": "dependent unmodeled"}
        if status == "assumed_conditionally_independent":
            if not e.get("independence", {}).get("assumption_recorded"):
                return {"status": "blocked", "reason": "independence assumption not recorded"}
            if not allow:
                return {"status": "blocked", "reason": "independence not acknowledged"}
        if status == "joint_likelihood_supplied":
            group = e.get("dependency_group")
            if not group:
                return {"status": "blocked", "reason": "joint likelihood without group"}
    groups = {}
    for e in evidence:
        group = e.get("dependency_group")
        if not group:
            continue
        groups.setdefault(group, []).append(e)
    for group, members in groups.items():
        joints = [m.get("joint_likelihood_by_hypothesis") for m in members if m.get("joint_likelihood_by_hypothesis")]
        if len(joints) > 1 and any(j != joints[0] for j in joints[1:]):
            return {"status": "blocked", "reason": f"conflicting joint likelihoods in {group}"}
        if members and any(m.get("independence", {}).get("status") == "joint_likelihood_supplied" for m in members) and not joints:
            return {"status": "blocked", "reason": f"missing joint likelihood in {group}"}
    product = {h["id"]: 1.0 for h in hypotheses}
    used_groups = set()
    for e in evidence:
        group = e.get("dependency_group")
        if group:
            if group in used_groups:
                continue
            used_groups.add(group)
            joint_values = next(
                (m.get("joint_likelihood_by_hypothesis") for m in groups[group] if m.get("joint_likelihood_by_hypothesis")),
                None,
            )
            if joint_values:
                for h in hypotheses:
                    v = joint_values.get(h["id"])
                    if not is_prob(v):
                        return {"status": "error", "reason": f"invalid joint likelihood for {h['id']}"}
                    product[h["id"]] *= v
                continue
        table = e.get("likelihood_by_hypothesis")
        if not table:
            return {"status": "error", "reason": "scalar or missing likelihood"}
        for h in hypotheses:
            v = table.get(h["id"])
            if not is_prob(v):
                return {"status": "error", "reason": f"invalid likelihood for {h['id']}"}
            product[h["id"]] *= v
    # Use the same joint update machinery for the product.
    fake = {
        "id": case["id"],
        "hypotheses": hypotheses,
        "likelihoods": product,
    }
    return joint(fake["hypotheses"], fake["likelihoods"])


def sensitivity(case):
    base = joint(case["hypotheses"], case["likelihoods"])
    if base["status"] not in ("normalized_joint", "relative_conditional"):
        return {"status": "blocked", "reason": base.get("reason")}
    prior_range = case.get("range", {}).get("H1") if case["id"].startswith("S1") else None
    likelihood_range = case.get("range", {}).get("H1") if case["id"].startswith("S2") else None
    values = []
    if prior_range:
        lo, hi = prior_range
        for p1 in (lo, hi):
            hyps = [dict(h) for h in case["hypotheses"]]
            hyps[0]["prior"] = p1
            hyps[1]["prior"] = 1 - p1
            r = joint(hyps, case["likelihoods"])
            if r["status"] in ("normalized_joint", "relative_conditional"):
                values.append(r["posterior"]["H1"])
    if likelihood_range and not prior_range:
        # The module reports the H1 row across one-factor variations of every
        # likelihood. Reproduce that full row: H1 range plus the default H2 range.
        l1_lo, l1_hi = likelihood_range
        for l1 in (l1_lo, l1_hi):
            ls = dict(case["likelihoods"])
            ls["H1"] = l1
            r = joint(case["hypotheses"], ls)
            if r["status"] in ("normalized_joint", "relative_conditional"):
                values.append(r["posterior"]["H1"])
        l2_base = case["likelihoods"].get("H2")
        if l2_base is not None:
            for l2 in (max(0.0, l2_base - 0.1), min(1.0, l2_base + 0.1)):
                ls = dict(case["likelihoods"])
                ls["H2"] = l2
                r = joint(case["hypotheses"], ls)
                if r["status"] in ("normalized_joint", "relative_conditional"):
                    values.append(r["posterior"]["H1"])
    return {"status": "ok", "H1_posterior_values": values, "H1_posterior_range": [min(values), max(values)] if values else None}


def sanitize(value):
    if isinstance(value, float) and not math.isfinite(value):
        return "Infinity" if value > 0 else "-Infinity"
    if isinstance(value, dict):
        return {k: sanitize(v) for k, v in value.items()}
    if isinstance(value, list):
        return [sanitize(v) for v in value]
    return value


def main():
    data = json.loads(CASES.read_text(encoding="utf-8"))
    result = {
        "schema": "crisistrace-independent-bayes-reference/v1",
        "source": "Python standard-library implementation; does not import src/bayesian",
        "cases": {},
    }
    for case in data["joint_cases"]:
        result["cases"][case["id"]] = joint(case["hypotheses"], case["likelihoods"])
    for case in data["pairwise_cases"]:
        result["cases"][case["id"]] = pairwise(case)
    for case in data["multi_evidence_cases"]:
        result["cases"][case["id"]] = multi(case)
    for case in data["sensitivity_cases"]:
        result["cases"][case["id"]] = sensitivity(case)
    result = sanitize(result)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(result['cases'])} independent Bayesian references to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
