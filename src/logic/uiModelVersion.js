/**
 * Browser UI default model version.
 *
 * The library default remains v1 so that frozen v1 tests and archived results
 * are not silently changed. The shipped browser application is the v2
 * (`crisistrace-model/v2.0.0-prng`) release, so the entry point selects v2
 * before rendering.
 *
 * Experiment runners select the version explicitly through
 * `CRISISTRACE_MODEL_VERSION` or `设置模型版本`; library tests that need v1 call
 * `重置模型版本` or set v1 explicitly.
 */

import { 设置模型版本, 模型版本V2 } from './modelVersion.js';

export const 界面模型版本 = 模型版本V2;

export function 应用界面模型版本() {
  return 设置模型版本(界面模型版本);
}
