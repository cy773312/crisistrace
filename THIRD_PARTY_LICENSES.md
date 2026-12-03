# Third-Party Licenses

CrisisTrace research code is licensed under Apache-2.0; original documentation and data are licensed under CC BY 4.0. This file is an inventory of third-party licenses, not a statement that the dependencies are relicensed. The runtime imports React, React DOM, Ajv, and Ajv Formats. The remaining packages are development, build, or test dependencies, and each retains its own license.

License identifiers below are taken from `package-lock.json` at the time of writing. Transitive dependencies are not listed individually; consult `package-lock.json` and each package's license file before redistribution. This file is an inventory, not legal advice.

| Package | Version | Declared license | Use |
| --- | --- | --- | --- |
| `react` | 18.3.1 | MIT | runtime |
| `react-dom` | 18.3.1 | MIT | runtime |
| `ajv` | 8.20.0 | MIT | runtime validation |
| `ajv-formats` | 3.0.1 | MIT | runtime validation |
| `vite` | 6.4.3 | MIT | build |
| `vitest` | 2.1.9 | MIT | test |
| `@vitejs/plugin-react` | 4.7.0 | MIT | build |
| `jsdom` | 29.1.1 | MIT | test |
| `@testing-library/react` | 16.3.2 | MIT | test |
| `@testing-library/jest-dom` | 6.9.1 | MIT | test |
| `@playwright/test` | 1.59.0 | Apache-2.0 | browser test |

Notes:

- `@playwright/test` and its `playwright` / `playwright-core` packages are Apache-2.0. Preserve their notices if the test tooling is redistributed.
- Transitive packages include MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, CC0-1.0, and CC-BY-4.0 licensed components. `caniuse-lite` data is CC-BY-4.0 and is used only by the build toolchain.
- No dependency is imported by the standalone HTML at runtime except the bundled React, React DOM, Ajv, and Ajv Formats code.
- The author confirmed personal copyright and no private distribution of the historical MIT text on 2026-12-03. Third-party compatibility and notices remain the author's responsibility before public distribution.
- The historical `LICENSE` text in this repository is an audit record, not the current release license.
- Third-party archival documents reproduced or cited in the Cuban case remain under their original terms; the CC BY 4.0 data license does not apply to them.
