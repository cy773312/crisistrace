/**
 * Phase 3.10 — 研究整合层公共入口。
 */

export {
  研究包schema,
  溯源schema,
  复现schema,
  反事实工件schema,
  不确定性工件schema,
  研究包版本,
  工作流阶段,
  工作流阶段标签,
  数据来源类型,
  数据来源标签,
  可进入经验更新,
  访问等级,
  解释边界,
  复现等级,
  复现等级标签,
  默认数值容差,
  默认统计容差,
} from './constants.js';

export {
  稳定序列化,
  稳定哈希,
  短哈希,
  场景指纹,
  研究标识,
  构建溯源图,
  验证溯源引用,
  文本,
} from './provenance.js';

export {
  审计证据边界,
  候选机制可否作为似然,
  反事实可否作为因果效应,
  审计工作区边界,
} from './boundary.js';

export {
  构建研究包,
  验证研究包,
  从研究包恢复状态,
  规范化反事实工件,
  规范化不确定性工件,
} from './bundle.js';

export {
  比较结构,
  复现运行,
  复现蒙特卡洛,
  复现反事实,
  复现研究包,
} from './replay.js';
