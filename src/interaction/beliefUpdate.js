/**
 * 信念与信任更新（兼容门面）
 *
 * Phase 3.4 将实现移动到：
 *   - src/beliefs/betaBelief.js   Beta 形状启发式敌意信念
 *   - src/beliefs/trust.js        Rescorla–Wagner 标量信任
 *
 * 本文件保留旧导出名，避免旧导入与旧测试失效。
 */

export {
  信念更新数学说明 as 信念更新规则,
  信念敌意,
  更新Beta信念,
  更新信念,
} from '../beliefs/betaBelief.js';
export {
  信任更新数学说明 as 信任更新规则,
  更新信任,
} from '../beliefs/trust.js';
