"""Analytic tests for the independent reference model.

Run from the `pro/` directory:
    python3 -m unittest discover -s tests/mathematical -p 'test_*.py' -v
"""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

PRO_DIR = Path(__file__).resolve().parents[2]
if str(PRO_DIR) not in sys.path:
    sys.path.insert(0, str(PRO_DIR))

from reference_model.model import (  # noqa: E402
    bayes_lr,
    beta_hostility,
    classify_outcome,
    multi_hypothesis_posterior,
    perceived_hostility,
    posterior_from_prior,
    sequential_update,
    softmax,
    tension,
    update_beta,
    update_trust,
    utility_terms,
    wilson_interval,
)


class TestSoftmax(unittest.TestCase):
    def test_equal_scores_are_uniform(self):
        self.assertEqual(softmax([0.0, 0.0]), [0.5, 0.5])

    def test_temperature_changes_sharpness(self):
        cold = softmax([1.0, 0.0], temperature=0.5)
        hot = softmax([1.0, 0.0], temperature=2.0)
        self.assertGreater(cold[0], hot[0])
        self.assertAlmostEqual(sum(cold), 1.0)
        self.assertAlmostEqual(sum(hot), 1.0)

    def test_large_values_do_not_overflow(self):
        probs = softmax([1000.0, 1001.0], temperature=1.0)
        self.assertTrue(all(math.isfinite(p) for p in probs))
        self.assertAlmostEqual(sum(probs), 1.0)


class TestUtility(unittest.TestCase):
    def setUp(self):
        self.actor = {
            "capability": 0.8,
            "resolve": 0.6,
            "risk_tolerance": 0.4,
            "position": 70,
            "trust": 0.5,
            "interest_salience": 0.8,
        }
        self.action = {"aggression": 0.5, "gain": 0.6, "cost": 0.3}
        self.ctx = {
            "threat": 0.6,
            "avg_opponent_capability": 0.5,
            "previous_cooperation": 0.4,
        }

    def test_six_terms_and_total(self):
        terms = utility_terms(self.actor, self.action, self.ctx)
        self.assertEqual(
            terms,
            {
                "interest": 0.4881,
                "security": 0.2403,
                "reputation": 0.1155,
                "cooperation": 0.1487,
                "cost": -0.163,
                "escalation": -0.1215,
                "total": 0.7081,
            },
        )


class TestBeliefAndTrust(unittest.TestCase):
    def test_beta_mean(self):
        self.assertEqual(beta_hostility(2, 2), 0.5)
        self.assertEqual(beta_hostility(1, 3), 0.75)

    def test_perceived_hostility_is_max(self):
        self.assertEqual(perceived_hostility([(2, 2), (1, 3)]), 0.75)
        self.assertEqual(perceived_hostility([]), 0.5)

    def test_beta_update(self):
        alpha, beta = update_beta(2, 2, action_aggression=1.0, learning_rate=0.1)
        self.assertEqual((alpha, beta), (2.0, 2.4))

    def test_trust_update(self):
        self.assertEqual(update_trust(0.5, 1.0, 0.1), 0.55)
        self.assertAlmostEqual(update_trust(0.95, 1.0, 0.5), 0.975)


class TestTension(unittest.TestCase):
    def test_resonance_and_inertia(self):
        self.assertEqual(tension(50, 0.5, 0.8), 65.08)

    def test_clamp_upper(self):
        self.assertEqual(tension(99, 1.0, 1.0), 100.0)

    def test_clamp_lower(self):
        self.assertEqual(tension(0, 0.0, 0.0), 0.0)


class TestOutcome(unittest.TestCase):
    def test_conflict_escalation(self):
        self.assertEqual(
            classify_outcome(
                [0.1, 0.5, 0.8],
                [10, 20, 90],
                [["signal"], ["limited"], ["full"]],
            ),
            "conflict_escalation",
        )

    def test_compromise_deescalation(self):
        self.assertEqual(
            classify_outcome(
                [0.1, 0.1, 0.1],
                [40, 35, 30],
                [["negotiate"], ["negotiate"], ["negotiate"]],
            ),
            "compromise_deescalation",
        )

    def test_stalemate(self):
        self.assertEqual(
            classify_outcome(
                [0.5, 0.5, 0.5],
                [50, 50, 50],
                [["signal"], ["signal"], ["signal"]],
            ),
            "stalemate",
        )


class TestBayes(unittest.TestCase):
    def test_likelihood_ratio(self):
        self.assertEqual(bayes_lr(0.8, 0.2), 4.0)
        self.assertIsNone(bayes_lr(0.0, 0.0))
        self.assertEqual(bayes_lr(0.5, 0.0), math.inf)

    def test_posterior(self):
        self.assertEqual(posterior_from_prior(0.5, 4.0), 0.8)
        self.assertEqual(posterior_from_prior(0.5, math.inf), 1.0)

    def test_sequential(self):
        final, steps = sequential_update(0.5, [4.0, 0.5])
        self.assertEqual(steps[0], 0.8)
        self.assertAlmostEqual(final, 2.0 / 3.0)
        self.assertAlmostEqual(steps[1], 2.0 / 3.0)

    def test_multi_hypothesis(self):
        posterior = multi_hypothesis_posterior([0.5, 0.3, 0.2], [0.8, 0.5, 0.2])
        self.assertAlmostEqual(posterior[0], 0.4 / 0.59)
        self.assertAlmostEqual(posterior[1], 0.15 / 0.59)
        self.assertAlmostEqual(posterior[2], 0.04 / 0.59)
        self.assertAlmostEqual(sum(posterior), 1.0)

    def test_multi_hypothesis_rejects_bad_prior_sum(self):
        with self.assertRaises(ValueError):
            multi_hypothesis_posterior([0.7, 0.7], [0.5, 0.5])


class TestWilson(unittest.TestCase):
    def test_balanced(self):
        lo, hi = wilson_interval(50, 100)
        self.assertAlmostEqual(lo, 0.40382982859014716)
        self.assertAlmostEqual(hi, 0.5961701714098528)

    def test_boundaries(self):
        lo, hi = wilson_interval(0, 10)
        self.assertGreaterEqual(lo, 0.0)
        self.assertLess(hi, 0.3)
        lo, hi = wilson_interval(10, 10)
        self.assertLess(lo, 0.8)
        self.assertEqual(hi, 1.0)


if __name__ == "__main__":
    unittest.main()
