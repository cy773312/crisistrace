/**
 * RNG factory: select v1 (frozen xorshift) or v2 (xoshiro128** + SplitMix64)
 * from the current model version.
 *
 * Call sites pass an explicit domain for v2 so that decision, parameter,
 * Monte Carlo, sensitivity, counterfactual, and calibration streams cannot
 * silently share seeds. v1 ignores the domain and preserves its frozen
 * behavior.
 */

import { 创建随机数 } from './rng.js';
import { 创建随机数V2, 派生流种子V2 } from './rng-v2.js';
import { 获取模型版本, 模型版本V2 } from './modelVersion.js';

export function 创建模型随机数(seed = 1, domain = 'decision') {
  if (获取模型版本() === 模型版本V2) {
    const 流种子 = 派生流种子V2({
      masterSeed: seed,
      domain,
      actorId: '',
      round: 0,
      streamIndex: 0,
    });
    return 创建随机数V2(流种子);
  }
  return 创建随机数(seed);
}

export function 创建模型流({
  masterSeed = 1,
  domain = 'decision',
  actorId = '',
  round = 0,
  streamIndex = 0,
} = {}) {
  if (获取模型版本() !== 模型版本V2) return null;
  const 流种子 = 派生流种子V2({ masterSeed, domain, actorId, round, streamIndex });
  return {
    模式: 'v2',
    流id: `v2:${domain}:${String(masterSeed)}:${String(actorId)}:${String(round)}:${String(streamIndex)}`,
    流种子: 流种子.toString(16).padStart(16, '0'),
    rand: 创建随机数V2(流种子),
  };
}
