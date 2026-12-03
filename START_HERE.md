# Start Here — CrisisTrace Research Core

**Status: public release `v2.0.0-prng`. Code is Apache-2.0; original documentation and data are CC BY 4.0. Repository: https://github.com/cy773312/crisistrace. Zenodo DOI: to be minted from the `v2.0.0-prng` release.**

## Run it

```bash
npm ci
./run.sh verify
```

## Expected values

- 89 JavaScript test files / 850 tests
- 21 Python reference tests
- 50 numerical checks
- Cuban selected run, seed `31016`: Asymmetric compromise; final tension `57.92`; peak `83.70`; 12 candidates (5 matched, 7 partial)
- Representative run, seed `22`: negotiated de-escalation; final tension `25.61`; peak `82.63`

## File map

| Path | Contents |
| --- | --- |
| `README.md` | Package overview and license summary |
| `RUN.md` | Unified commands and expected values |
| `PACKAGE_MANIFEST.md` | Included/excluded files, sanitization, verification |
| `REPRODUCE.md` | Detailed reproduction guide |
| `LICENSE`, `LICENSE-DATA`, `NOTICE` | Activated licenses and scope |
| `src/`, `tests/` | Research core and tests |
| `results-v2/`, `figures-v2/` | v2 results and figures |
| `cases/cuban_missile_crisis/v2/` | v2 case JSON (seed 31016) |
| `archive/v1-ssrn-preprint/` | Frozen v1 archive and results tarball |
| `docs/` | Model and method documentation |
| `docs/history/` | v1-era audit documents, retained for history |
| `AI_USAGE.md`, `AUTHORSHIP.md`, `COPYRIGHT.md` | Disclosure and attribution |
| `CITATION.cff`, `CHANGELOG.md` | Citation and change history |

## What is not shipped

- The JCSS manuscript and cover letter are separate from this code package.
- Internal review documents and v1 figures are not included. Expanded v1 results
  are retained under `results/` because the artifact tests read them, and are also
  preserved in `archive/v1-ssrn-preprint/v1-results.tar.gz`.
- The package is public at https://github.com/cy773312/crisistrace. A Zenodo DOI
  will be minted from the `v2.0.0-prng` release. Until the DOI exists, cite the
  repository URL and do not describe the package as Zenodo-archived.
