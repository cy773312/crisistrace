#!/usr/bin/env bash
# Paper-level reproduction for the JCSS v2 manuscript.
#
# Runs every retained v2 computational experiment in an isolated copy, copies
# the outputs to results-v2/ and figures-v2/, and checks the manuscript's
# retained numbers. It does not overwrite the v1 results.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/crisistrace-paper-repro.XXXXXX")"
LOG="$ROOT/results-v2/reproduction.log"
mkdir -p "$ROOT/results-v2"
: > "$LOG"
exec > >(tee -a "$LOG") 2>&1

cleanup() {
  rm -rf "$WORK"
}
trap cleanup EXIT

echo "== Paper-level reproduction =="
echo "root: $ROOT"
echo "work: $WORK"
echo "model: crisistrace-model/v2.0.0-prng"
date -u

rsync -a \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude 'dist-standalone' \
  --exclude 'dist-jcss-candidate' \
  --exclude 'CrisisTrace.html' \
  --exclude 'archive' \
  --exclude 'results-v2' \
  --exclude 'figures-v2' \
  "$ROOT/" "$WORK/"

ln -s "$ROOT/node_modules" "$WORK/node_modules"

# Remove v1 outputs that the runners refuse to overwrite.
rm -rf "$WORK/results/pilot/phase4.3-pilot"
rm -rf "$WORK/results/raw/tracing" "$WORK/results/processed/tracing"
rm -rf "$WORK/results/raw/mechanisms" "$WORK/results/processed/mechanisms"
rm -rf "$WORK/results/raw/counterfactual" "$WORK/results/processed/counterfactual"
rm -rf "$WORK/results/phase7r"

export CRISISTRACE_MODEL_VERSION=v2.0.0-prng
export CRISISTRACE_SKIP_SOBOL=1

cd "$WORK"

echo "== Pilot =="
node experiments/pilot/run-pilot.mjs

echo "== Trace evaluation =="
node experiments/tracing/run-trace-evaluation.mjs

echo "== Mechanism evaluation =="
node experiments/mechanisms/run-mechanism-evaluation.mjs

echo "== Counterfactual first pass (formal results; summary waits for checks) =="
if ! node experiments/counterfactual/run-counterfactual-experiments.mjs; then
  echo "First counterfactual pass stopped at the summary stage (expected: checks not yet generated)."
fi
if [ ! -d results/raw/counterfactual/formal ]; then
  echo "ERROR: formal counterfactual results were not produced." >&2
  exit 1
fi

echo "== Counterfactual randomness checks =="
node experiments/counterfactual/run-randomness-checks.mjs

echo "== Counterfactual protocol checks =="
node experiments/counterfactual/run-protocol-checks.mjs

echo "== Counterfactual final pass =="
rm -rf results/raw/counterfactual/formal results/processed/counterfactual figures/counterfactual
node experiments/counterfactual/run-counterfactual-experiments.mjs

echo "== Workflow conformance benchmark =="
node experiments/phase7r/run-workflow-benchmark.mjs

echo "== Randomness experiment =="
node experiments/monte_carlo/run-randomness-experiment.mjs

echo "== Parameter uncertainty =="
node experiments/monte_carlo/run-parameter-uncertainty.mjs

echo "== Local and Morris sensitivity (Sobol skipped) =="
node experiments/sensitivity/run-sensitivity-experiments.mjs

echo "== Cuban case =="
node cases/cuban_missile_crisis/run-case-demo.mjs

echo "== Copy v2 outputs =="
rm -rf "$ROOT/results-v2/pilot" "$ROOT/results-v2/raw" "$ROOT/results-v2/processed" "$ROOT/results-v2/phase7r" "$ROOT/figures-v2" "$ROOT/cases/cuban_missile_crisis/v2"
mkdir -p "$ROOT/results-v2/pilot" "$ROOT/results-v2/raw" "$ROOT/results-v2/processed" \
         "$ROOT/results-v2/phase7r" "$ROOT/figures-v2" "$ROOT/cases/cuban_missile_crisis/v2"

rsync -a results/pilot/phase4.3-pilot "$ROOT/results-v2/pilot/"
rsync -a results/raw/tracing "$ROOT/results-v2/raw/"
rsync -a results/processed/tracing "$ROOT/results-v2/processed/"
rsync -a results/raw/mechanisms "$ROOT/results-v2/raw/"
rsync -a results/processed/mechanisms "$ROOT/results-v2/processed/"
rsync -a results/raw/counterfactual "$ROOT/results-v2/raw/"
rsync -a results/processed/counterfactual "$ROOT/results-v2/processed/"
rsync -a results/phase7r "$ROOT/results-v2/"

mkdir -p "$ROOT/results-v2/raw/monte_carlo" "$ROOT/results-v2/raw/sensitivity"
for f in parameter_uncertainty.json randomness_experiment.json decomposition.json sample_size.json structural_uncertainty.json; do
  cp "results/raw/monte_carlo/$f" "$ROOT/results-v2/raw/monte_carlo/"
done
cp results/raw/sensitivity/local_sensitivity.json results/raw/sensitivity/morris.json "$ROOT/results-v2/raw/sensitivity/"

cp cases/cuban_missile_crisis/case_demo.json cases/cuban_missile_crisis/case_record.json "$ROOT/cases/cuban_missile_crisis/v2/"

for d in trace_integrity mechanism_evaluation counterfactual monte_carlo sensitivity; do
  mkdir -p "$ROOT/figures-v2/$d"
done
cp figures/trace_integrity/*.svg "$ROOT/figures-v2/trace_integrity/" 2>/dev/null || true
cp figures/mechanism_evaluation/*.svg "$ROOT/figures-v2/mechanism_evaluation/" 2>/dev/null || true
cp figures/counterfactual/*.svg "$ROOT/figures-v2/counterfactual/" 2>/dev/null || true
cp figures/monte_carlo/*.svg "$ROOT/figures-v2/monte_carlo/" 2>/dev/null || true
cp figures/sensitivity/local_sensitivity.svg figures/sensitivity/morris_mu_sigma.svg "$ROOT/figures-v2/sensitivity/" 2>/dev/null || true

echo "== Numerical audit =="
cd "$ROOT"
node scripts/check-paper-numbers.mjs

echo "== Paper-level reproduction complete =="
date -u
