#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

case "${1:-}" in
  install)
    npm ci
    ;;
  test)
    npm test
    ;;
  python)
    npm run test:python
    ;;
  build)
    npm run build
    ;;
  case)
    CRISISTRACE_MODEL_VERSION=v2.0.0-prng node cases/cuban_missile_crisis/run-case-demo.mjs
    cp cases/cuban_missile_crisis/case_demo.json cases/cuban_missile_crisis/v2/case_demo.json
    cp cases/cuban_missile_crisis/case_record.json cases/cuban_missile_crisis/v2/case_record.json
    ;;
  experiment)
    rm -rf experiments/runs/repro-cuban-22
    CRISISTRACE_MODEL_VERSION=v2.0.0-prng node scripts/run-experiment.mjs \
      --scenario cuban-1962 \
      --seed 22 \
      --experiment-id repro-cuban-22 \
      --out experiments/runs/repro-cuban-22
    ;;
  paper)
    bash scripts/reproduce-paper.sh
    ;;
  verify)
    echo "== JavaScript tests =="
    npm test
    echo "== Python reference tests =="
    npm run test:python
    echo "== Build =="
    npm run build
    echo "== Cuban case =="
    CRISISTRACE_MODEL_VERSION=v2.0.0-prng node cases/cuban_missile_crisis/run-case-demo.mjs
    cp cases/cuban_missile_crisis/case_demo.json cases/cuban_missile_crisis/v2/case_demo.json
    cp cases/cuban_missile_crisis/case_record.json cases/cuban_missile_crisis/v2/case_record.json
    echo "== Representative run =="
    rm -rf experiments/runs/repro-cuban-22
    CRISISTRACE_MODEL_VERSION=v2.0.0-prng node scripts/run-experiment.mjs \
      --scenario cuban-1962 \
      --seed 22 \
      --experiment-id repro-cuban-22 \
      --out experiments/runs/repro-cuban-22
    echo "== Numerical audit =="
    node scripts/check-paper-numbers.mjs
    echo "== Done =="
    ;;
  *)
    echo "Usage: ./run.sh {install|test|python|build|case|experiment|verify|paper}" >&2
    exit 2
    ;;
esac
