"""Independent reference implementation of CrisisTrace's core mathematics.

This module is deliberately written from the equations in
``docs/MATHEMATICAL_MODEL.md`` rather than imported from the JavaScript
implementation. It is intended for cross-checking, not for production.
"""

from __future__ import annotations

import math
from typing import Dict, Iterable, List, Mapping, Optional, Sequence, Tuple


def clamp(x: float, lo: float, hi: float) -> float:
    """Clamp ``x`` to [lo, hi]; NaN maps to lo."""
    if math.isnan(x):
        return lo
    return min(hi, max(lo, x))


def round4(x: float) -> float:
    """Round to four decimals, matching the JS helper's intent."""
    return round(x + 1e-12, 4)


def softmax(values: Sequence[float], temperature: float = 1.0) -> List[float]:
    """Stable softmax with a uniform fallback for degenerate sums."""
    tau = max(float(temperature), 1e-6)
    if not values:
        return []
    m = max(values)
    exps = [math.exp((v - m) / tau) for v in values]
    total = sum(exps)
    if not math.isfinite(total) or total <= 0:
        return [1.0 / len(values) for _ in values]
    return [v / total for v in exps]


def beta_hostility(alpha: float, beta: float) -> float:
    """Posterior mean of a Beta distribution."""
    total = alpha + beta
    if not math.isfinite(total) or total <= 0:
        return 0.5
    return clamp(beta / total, 0.0, 1.0)


def perceived_hostility(beliefs: Sequence[Tuple[float, float]]) -> float:
    """max_j beta_j/(alpha_j+beta_j); empty -> 0.5."""
    if not beliefs:
        return 0.5
    return max(beta_hostility(a, b) for a, b in beliefs)


def context(
    beliefs: Sequence[Tuple[float, float]],
    opponent_capabilities: Sequence[float],
    previous_actions_aggression: Optional[Sequence[float]] = None,
    default_cooperation: float = 0.4,
) -> Dict[str, float]:
    """Compute the three context variables used by the scoring function."""
    threat = perceived_hostility(beliefs)
    avg_cap = sum(opponent_capabilities) / len(opponent_capabilities) if opponent_capabilities else 0.0
    if previous_actions_aggression:
        prev_coop = sum(1.0 - h for h in previous_actions_aggression) / len(previous_actions_aggression)
    else:
        prev_coop = default_cooperation
    return {"threat": round4(threat), "avg_opponent_capability": round4(avg_cap), "previous_cooperation": round4(prev_coop)}


def utility_terms(
    actor: Mapping[str, float],
    action: Mapping[str, float],
    ctx: Mapping[str, float],
    weights: Optional[Mapping[str, float]] = None,
) -> Dict[str, float]:
    """Return the six rounded scoring terms and their total."""
    base = {"interest": 1.0, "security": 0.9, "reputation": 0.55, "cooperation": 0.75, "cost": 1.05, "escalation": 0.9}
    w = dict(base)
    if weights:
        w.update(weights)
    position = clamp(actor["position"] / 100.0, 0.0, 1.0)
    resolve = clamp(actor["resolve"], 0.0, 1.0)
    risk = clamp(actor["risk_tolerance"], 0.0, 1.0)
    trust = clamp(actor["trust"], 0.0, 1.0)
    capability = clamp(actor["capability"], 0.0, 1.0)
    threat = clamp(ctx["threat"], 0.0, 1.0)
    opp_cap = clamp(ctx["avg_opponent_capability"], 0.0, 1.0)
    prev_coop = clamp(ctx["previous_cooperation"], 0.0, 1.0)
    salience = clamp(actor.get("interest_salience", 1.0), 0.2, 1.5)

    h = float(action["aggression"])
    g = float(action["gain"])
    c = float(action["cost"])

    interest = g * (0.35 + 0.65 * position) * (1 + 0.15 * (1 - trust)) * (0.7 + 0.3 * salience)
    security = h * threat * (0.45 + 0.55 * capability)
    reputation = h * resolve * 0.7
    cooperation = (1 - h) * (0.35 + 0.65 * prev_coop) * (0.3 + 0.7 * trust)
    cost_term = c * (1 - risk) * (0.5 + 0.5 * opp_cap) * (1 + 0.25 * threat)
    escalation = h * h * (1 - risk) * 0.9

    terms = {
        "interest": round4(w["interest"] * interest),
        "security": round4(w["security"] * security),
        "reputation": round4(w["reputation"] * reputation),
        "cooperation": round4(w["cooperation"] * cooperation),
        "cost": round4(-w["cost"] * cost_term),
        "escalation": round4(-w["escalation"] * escalation),
    }
    terms["total"] = round4(sum(terms.values()))
    return terms


def update_beta(alpha: float, beta: float, action_aggression: float, learning_rate: float) -> Tuple[float, float]:
    """Fractional pseudo-count update; strict Bernoulli only for binary h."""
    strength = max(0.0, learning_rate) * 4.0
    return alpha + (1.0 - action_aggression) * strength, beta + action_aggression * strength


def update_trust(trust: float, mean_cooperation: float, learning_rate: float) -> float:
    """Rescorla-Wagner trust update."""
    return clamp(trust + learning_rate * (mean_cooperation - trust), 0.0, 1.0)


def tension(previous: float, mean_aggression: float, max_aggression: float) -> float:
    """Model-internal tension recursion."""
    resonance = 0.0
    if max_aggression >= 0.62 and mean_aggression >= 0.5:
        resonance = 9.0
    elif max_aggression <= 0.2:
        resonance = -7.0
    elif mean_aggression <= 0.25:
        resonance = -3.0
    target = 100.0 * (0.55 * mean_aggression + 0.45 * max_aggression)
    return round(clamp(0.55 * previous + 0.45 * target + resonance, 0.0, 100.0), 2)


ACTION_AGGRESSION = {
    "concede": 0.00,
    "negotiate": 0.12,
    "signal": 0.34,
    "limited": 0.64,
    "full": 1.00,
    "coalition": 0.24,
    "delay": 0.04,
    "legal": 0.18,
    "sanction": 0.44,
    "exercise": 0.62,
}


def classify_outcome(
    round_aggressions: Sequence[float],
    tensions: Sequence[float],
    actions: Sequence[Sequence[str]],
) -> str:
    """Ordered threshold classification; actions are action-key strings per round."""
    if not tensions:
        return "not_run"
    end = sum(round_aggressions[-2:]) / len(round_aggressions[-2:])
    start = sum(round_aggressions[:2]) / len(round_aggressions[:2])
    trend = end - start
    final = tensions[-1]
    peak = max(tensions)
    negotiation = {"negotiate", "concede", "coalition", "delay", "legal"}
    has_negotiation = any(negotiation.intersection(set(a)) for a in actions)
    last_aggression = [ACTION_AGGRESSION.get(a) for a in (actions[-1] if actions else [])]
    last_aggression = [a for a in last_aggression if a is not None]
    has_hard = any(a >= 0.6 for a in last_aggression)
    has_concession = any(a <= 0.12 for a in last_aggression)
    if final >= 82 or (end >= 0.62 and trend > 0.08) or (peak >= 90 and final >= 70):
        return "conflict_escalation"
    if end <= 0.22 and has_negotiation:
        return "compromise_deescalation"
    if final <= 32:
        return "crisis_deescalation"
    if trend > 0.12:
        return "sustained_confrontation"
    if has_hard and has_concession:
        return "asymmetric_compromise"
    return "stalemate"


def bayes_lr(p_e_h: float, p_e_not_h: float) -> Optional[float]:
    """Pairwise likelihood ratio; 0/0 -> None; x/0 -> inf."""
    if not (0.0 <= p_e_h <= 1.0 and 0.0 <= p_e_not_h <= 1.0):
        raise ValueError("probabilities must be in [0,1]")
    if p_e_not_h == 0:
        return None if p_e_h == 0 else math.inf
    return p_e_h / p_e_not_h


def posterior_from_prior(prior: float, lr: float) -> float:
    """P(H|E) from P(H) and LR."""
    if not (0.0 < prior < 1.0):
        raise ValueError("prior must be in (0,1)")
    if lr < 0:
        raise ValueError("LR must be non-negative")
    if math.isinf(lr):
        return 1.0
    odds = prior / (1.0 - prior)
    posterior_odds = odds * lr
    if math.isinf(posterior_odds):
        return 1.0
    return posterior_odds / (1.0 + posterior_odds)


def sequential_update(prior: float, lrs: Iterable[float]) -> Tuple[float, List[float]]:
    """Sequential Bayesian updating; returns final and intermediate posteriors."""
    current = prior
    steps = []
    for lr in lrs:
        current = posterior_from_prior(current, lr)
        steps.append(current)
    return current, steps


def multi_hypothesis_posterior(priors: Sequence[float], likelihoods: Sequence[float]) -> List[float]:
    """Normalized posterior for competing hypotheses; validates prior sum."""
    if len(priors) != len(likelihoods):
        raise ValueError("priors and likelihoods must have equal length")
    if any(not (0.0 < p < 1.0) for p in priors):
        raise ValueError("priors must be in (0,1)")
    if abs(sum(priors) - 1.0) > 1e-9:
        raise ValueError("priors must sum to 1")
    numerators = [p * l for p, l in zip(priors, likelihoods)]
    total = sum(numerators)
    if total <= 0:
        raise ValueError("normalizing constant must be positive")
    return [n / total for n in numerators]


def wilson_interval(successes: int, n: int, z: float = 1.96) -> Tuple[float, float]:
    """Wilson score interval for a binomial proportion."""
    if n <= 0 or successes < 0 or successes > n:
        raise ValueError("require n>0 and 0<=successes<=n")
    p = successes / n
    z2 = z * z
    denom = 1.0 + z2 / n
    center = (p + z2 / (2.0 * n)) / denom
    half = (z * math.sqrt((p * (1.0 - p)) / n + z2 / (4.0 * n * n))) / denom
    return max(0.0, center - half), min(1.0, center + half)
