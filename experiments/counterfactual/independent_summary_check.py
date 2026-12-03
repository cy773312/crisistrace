#!/usr/bin/env python3
"""Independent re-computation of the Phase 4.6 formal summary statistics.

Uses only the Python standard library and the raw pair files. It does not
import the JavaScript analysis code. The check covers means, medians, sample
SD, standard errors, t intervals, bootstrap medians, Wilson intervals, sign
counts, and first-divergence counts.
"""

import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / "results" / "raw" / "counterfactual"
FORMAL = RAW / "formal"
OUT = RAW / "independent_analysis_check.json"

T95 = [
    12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306,
    2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120,
    2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064,
    2.060, 2.056, 2.052, 2.048, 2.045, 2.042, 2.040, 2.037,
    2.035, 2.032, 2.030, 2.028, 2.026, 2.024, 2.023, 2.021,
    2.020, 2.018, 2.017, 2.015, 2.014, 2.013, 2.012, 2.011,
    2.010, 2.009, 2.008, 2.007, 2.006, 2.005, 2.004, 2.003,
    2.002, 2.002, 2.001, 2.000,
]


def t95(df):
    n = max(1, int(df))
    return T95[n - 1] if n <= 60 else 1.96


def quantile(sorted_values, p):
    n = len(sorted_values)
    if n == 0:
        return None
    if n == 1:
        return sorted_values[0]
    pos = (n - 1) * p
    low = math.floor(pos)
    high = math.ceil(pos)
    w = pos - low
    return sorted_values[low] * (1 - w) + sorted_values[high] * w


def u32(x):
    return x & 0xFFFFFFFF


def i32(x):
    x = u32(x)
    return x - 0x100000000 if x >= 0x80000000 else x


def imul(a, b):
    return i32(u32(a) * u32(b))


def mulberry32(seed):
    a = i32(seed)

    def rand():
        nonlocal a
        a = i32(a + 0x6D2B79F5)
        t = imul(a ^ (u32(a) >> 15), 1 | a)
        t = i32(t + imul(t ^ (u32(t) >> 7), 61 | t)) ^ t
        return u32(t ^ (u32(t) >> 14)) / 4294967296

    return rand


def bootstrap_median(values, seed=20261203, iterations=1000):
    if len(values) < 2:
        return None
    rand = mulberry32(seed)
    medians = []
    for _ in range(iterations):
        sample = sorted(values[math.floor(rand() * len(values))] for _ in range(len(values)))
        medians.append(quantile(sample, 0.5))
    medians.sort()
    return {
        "lower": quantile(medians, 0.025),
        "upper": quantile(medians, 0.975),
        "iterations": iterations,
        "seed": seed,
    }


def describe(values):
    values = [v for v in values if isinstance(v, (int, float)) and math.isfinite(v)]
    n = len(values)
    if n == 0:
        return {"n": 0}
    ordered = sorted(values)
    mean = sum(values) / n
    var = sum((x - mean) ** 2 for x in values) / (n - 1) if n > 1 else None
    sd = math.sqrt(var) if var is not None else None
    se = sd / math.sqrt(n) if sd is not None else None
    t = t95(n - 1) if n > 1 else None
    return {
        "n": n,
        "mean": mean,
        "median": quantile(ordered, 0.5),
        "sd": sd,
        "standard_error": se,
        "t_interval": None if se is None else {
            "lower": mean - t * se,
            "upper": mean + t * se,
            "df": n - 1,
            "t": t,
        },
        "median_bootstrap": bootstrap_median(values),
        "positive": sum(1 for x in values if x > 1e-12),
        "zero": sum(1 for x in values if abs(x) <= 1e-12),
        "negative": sum(1 for x in values if x < -1e-12),
    }


def wilson(success, total):
    if total <= 0:
        return None
    p = success / total
    z = 1.96
    z2 = z * z
    denom = 1 + z2 / total
    center = (p + z2 / (2 * total)) / denom
    half = z * math.sqrt(p * (1 - p) / total + z2 / (4 * total * total)) / denom
    return {"lower": max(0.0, center - half), "upper": min(1.0, center + half)}


def close(a, b, tol=1e-9):
    if a is None and b is None:
        return True
    if a is None or b is None:
        return False
    return abs(a - b) <= tol


def main():
    summary = json.loads((ROOT / "results" / "processed" / "counterfactual" / "summary.json").read_text())
    js_by_id = {e["experiment_id"]: e for e in summary["experiments"]}
    checks = []
    for raw_file in sorted(FORMAL.glob("CF-*.json")):
        raw = json.loads(raw_file.read_text())
        eid = raw["experiment"]["experiment_id"]
        comparable = [p for p in raw["pairs"] if p["comparable"] and p.get("metrics")]
        values = [p["metrics"]["final_tension"]["difference"] for p in comparable]
        py = describe(values)
        js = js_by_id[eid]["differences"]["final_tension"]
        fields = ["n", "mean", "median", "sd", "standard_error", "positive", "zero", "negative"]
        field_ok = all(close(py.get(f), js.get(f)) for f in fields)
        interval_ok = close(py["t_interval"]["lower"], js["t_interval"]["lower"]) and close(
            py["t_interval"]["upper"], js["t_interval"]["upper"]
        )
        boot_ok = close(py["median_bootstrap"]["lower"], js["median_bootstrap"]["lower"]) and close(
            py["median_bootstrap"]["upper"], js["median_bootstrap"]["upper"]
        )
        changed = sum(1 for p in comparable if p["metrics"]["outcome"]["是否变化"])
        w = wilson(changed, len(comparable))
        outcome_ok = changed == js_by_id[eid]["outcome"]["changed"] and close(
            w["lower"], js_by_id[eid]["outcome"]["wilson_95"]["lower"]
        ) and close(w["upper"], js_by_id[eid]["outcome"]["wilson_95"]["upper"])
        # First-divergence counts.
        intervention_round = raw["analysis"]["direct_effect"]["intervention_round"]
        counts = {"none": 0, "immediate": 0, "delayed": 0, "unknown": 0}
        for p in comparable:
            fd = p.get("first_divergence")
            if fd is None:
                counts["none"] += 1
            elif fd.get("回合") is None:
                counts["unknown"] += 1
            elif fd["回合"] <= intervention_round:
                counts["immediate"] += 1
            else:
                counts["delayed"] += 1
        divergence_ok = counts == js_by_id[eid]["path"]["first_divergence"]
        checks.append({
            "experiment_id": eid,
            "n_comparable": len(comparable),
            "statistics_ok": field_ok,
            "t_interval_ok": interval_ok,
            "bootstrap_median_ok": boot_ok,
            "outcome_wilson_ok": outcome_ok,
            "first_divergence_ok": divergence_ok,
            "python": py,
            "javascript": js,
            "python_outcome": {"changed": changed, "wilson_95": w},
        })

    result = {
        "schema": "crisistrace-counterfactual-independent-analysis-check/v1",
        "phase": "4.6",
        "source": "Python standard library; reads raw pair files; does not import the JavaScript analysis",
        "all_pass": all(
            c["statistics_ok"] and c["t_interval_ok"] and c["bootstrap_median_ok"]
            and c["outcome_wilson_ok"] and c["first_divergence_ok"]
            for c in checks
        ),
        "checks": checks,
    }
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"all_pass": result["all_pass"], "experiments": [
        {k: c[k] for k in ("experiment_id", "statistics_ok", "t_interval_ok", "bootstrap_median_ok", "outcome_wilson_ok", "first_divergence_ok")}
        for c in checks
    ]}, ensure_ascii=False, indent=2))
    return 0 if result["all_pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
