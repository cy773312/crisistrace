/**
 * 候选因果机制探索模块的公共入口。
 *
 * 所有函数都是纯函数：输入事件记录，输出带证据事件 ID 的候选。
 * 不自动确认机制，不调用语言模型，不把规则匹配解释为经验验证。
 */

export {
  机制模板库,
  模板版本,
  模板id列表,
  获取模板,
  活动模板,
} from './templates.js';

export {
  匹配器版本,
  机制schema,
  匹配状态,
  匹配状态标签,
  规则满足比例说明,
  匹配单个模板,
  提取事件候选机制,
} from './matcher.js';

export {
  比较候选机制,
} from './compare.js';

export {
  审阅状态,
  审阅状态标签,
  规范化机制审阅,
  更新审阅,
  应用机制审阅,
  机制审阅摘要,
} from './review.js';

export {
  事件摘要,
  解释候选机制,
} from './explain.js';

export {
  整理事件链,
} from './eventChain.js';
