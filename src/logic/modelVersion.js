/**
 * Model-version selection.
 *
 * v1 is the frozen research model. v2 is the standard-PRNG migration
 * (`crisistrace-model/v2.0.0-prng`). The default remains v1 so that the
 * existing frozen results and tests are not silently changed. Experiment
 * runners select v2 explicitly via `CRISISTRACE_MODEL_VERSION` or
 * `设置模型版本`.
 */

export const 模型版本V1 = 'crisistrace-model/v1';
export const 模型版本V2 = 'crisistrace-model/v2.0.0-prng';
export const 默认模型版本 = 模型版本V1;

export function 规范化模型版本(值) {
  const v = String(值 ?? '');
  return v === 模型版本V2 || v === 'v2.0.0-prng' || v === 'v2'
    ? 模型版本V2
    : 模型版本V1;
}

function 环境模型版本() {
  try {
    if (typeof process !== 'undefined' && process?.env?.CRISISTRACE_MODEL_VERSION) {
      return process.env.CRISISTRACE_MODEL_VERSION;
    }
  } catch {
    // Browser or restricted runtime: no process environment.
  }
  return undefined;
}

let 当前模型版本 = 规范化模型版本(环境模型版本() || 默认模型版本);

export function 获取模型版本() {
  return 当前模型版本;
}

export function 设置模型版本(值) {
  当前模型版本 = 规范化模型版本(值);
  return 当前模型版本;
}

export function 重置模型版本() {
  当前模型版本 = 规范化模型版本(环境模型版本() || 默认模型版本);
  return 当前模型版本;
}

export function 使用模型版本(值, fn) {
  const 原版本 = 当前模型版本;
  设置模型版本(值);
  try {
    return fn();
  } finally {
    当前模型版本 = 原版本;
  }
}
