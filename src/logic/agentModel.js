/**
 * 多主体决策模型（兼容门面）
 *
 * 实现已按 Phase 3.3 拆分到：
 *   - src/agents/actorState.js       行为体固定属性/动态状态/信念
 *   - src/decision/actionSpace.js    行动空间与战略元数据
 *   - src/decision/roleWeights.js    角色权重
 *   - src/decision/context.js        决策上下文
 *   - src/decision/scoring.js        六项加权评分
 *   - src/decision/selection.js      softmax / Gumbel-max
 *   - src/interaction/beliefUpdate.js Beta 信念与 RW 信任更新
 *   - src/interaction/tension.js     攻击性统计与紧张度
 *
 * 本文件保留原有导出名，避免旧导入、旧记录与旧测试失效。
 * 数值行为未改变；新增字段只用于追踪与文档，不进入评分。
 */

export { 行动库, 行动映射, 行动类别说明 } from '../decision/actionSpace.js';
export {
  固定属性,
  动态状态,
  初始化行为体状态,
  初始化信念,
  信念敌意,
  采集信念,
  构建行为体终态,
  验证行为体结构,
} from '../agents/actorState.js';
export { 计算上下文 } from '../decision/context.js';
export {
  计算效用分解,
  生成效用表,
  生成决策理由,
  效用项顺序,
  决策规则说明,
} from '../decision/scoring.js';
export { 选择行动, 选择规则说明 } from '../decision/selection.js';
export { 更新信念, 更新信任 } from '../interaction/beliefUpdate.js';
export { 攻击性统计 } from '../interaction/tension.js';
