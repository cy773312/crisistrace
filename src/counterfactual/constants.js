/**
 * 模型内反事实实验的常量与解释边界。
 *
 * 这里的“反事实”指：在同一个模型、同一组初始条件和同一随机流设计下，
 * 改变一个（或一组）被明确指定的变量，然后让模型按自身规则继续演化。
 * 它不是历史反事实的证明，也不是统计因果识别，更不是现实世界的因果效应。
 */

export const 反事实schema = 'crisistrace-counterfactual/v1';
export const 干预schema = 'crisistrace-intervention/v1';
export const 基线schema = 'crisistrace-counterfactual-baseline/v1';
export const 分支schema = 'crisistrace-counterfactual-branch/v1';
export const 比较schema = 'crisistrace-counterfactual-comparison/v1';
export const 配对schema = 'crisistrace-counterfactual-paired/v1';

export const 干预类型 = Object.freeze({
  初始参数: 'INITIAL_PARAMETER',
  动态状态: 'DYNAMIC_STATE',
  行动: 'ACTION',
  信息: 'INFORMATION',
  规则: 'RULE',
});

export const 干预类型说明 = Object.freeze({
  [干预类型.初始参数]: {
    标签: '初始参数干预',
    应用阶段: '推演开始前',
    含义: '改变场景中的行为体参数或模型初始参数，然后从第 1 回合重新开始。',
    不可混淆: '不能把初始参数干预的结果解释为“某个回合内发生的变化”。',
  },
  [干预类型.动态状态]: {
    标签: '动态状态干预',
    应用阶段: '指定回合开始时',
    含义: '改变信任、立场值、Beta 信念、累计效用或紧张度等运行时状态。',
    不可混淆: '不能把状态干预与参数干预混为一个效应；状态在干预后仍按模型规则演化。',
  },
  [干预类型.行动]: {
    标签: '行动干预',
    应用阶段: '指定回合决策时',
    含义: '强制某个行为体在指定回合执行行动集内的一个行动。',
    不可混淆: '强制行动只表示“模型在该回合被要求这样做”，不是现实决策者的行为。',
  },
  [干预类型.信息]: {
    标签: '信息干预',
    应用阶段: '指定回合开始时',
    含义: '改变行为体可见的信息结构（完全信息 / 能力不完全信息）。',
    不可混淆: '这是风格化信息结构，不是贝叶斯博弈或不完全信息均衡。',
  },
  [干预类型.规则]: {
    标签: '规则干预',
    应用阶段: '指定回合开始时',
    含义: '改变决策温度或信念/信任学习率等行为规则参数。',
    不可混淆: '规则干预改变模型方程的参数，不改变方程结构；不能声称“发现了新的因果机制”。',
  },
});

export const 干预模式 = Object.freeze({
  一次性: 'one_shot',
  持续: 'sustained',
});

export const 干预模式说明 = Object.freeze({
  [干预模式.一次性]: '只在干预回合应用一次；之后目标变量按模型规则自由演化。',
  [干预模式.持续]: '在干预窗口内每回合开始时重新应用目标值；只固定被指定的变量，其他变量继续演化。',
});

export const 应用阶段 = Object.freeze({
  推演前: 'BEFORE_RUN',
  回合开始: 'ROUND_START',
});

export const 比较状态 = Object.freeze({
  可比较: 'comparable',
  前缀不一致: 'blocked_prefix_mismatch',
  条件不满足: 'blocked_condition_mismatch',
  缺少记录: 'blocked_missing_record',
});

export const 比较状态说明 = Object.freeze({
  [比较状态.可比较]: '基线与分支共享模型版本、场景、种子和随机流设计，且干预前轨迹一致。',
  [比较状态.前缀不一致]: '干预前轨迹与基线不一致，不能把后续差异归因于干预。',
  [比较状态.条件不满足]: '基线与分支的种子、场景、模型版本或随机流设计不一致。',
  [比较状态.缺少记录]: '缺少基线或分支运行记录。',
});

export const 指标键 = Object.freeze({
  最终紧张度: 'final_tension',
  峰值紧张度: 'peak_tension',
  回合数: 'round_count',
  平均攻击性: 'mean_aggression',
  升级回合比例: 'escalation_round_share',
  行动差异比例: 'action_difference_share',
  最终信任差: 'final_trust_difference',
  最终威胁信念差: 'final_threat_belief_difference',
});

export const 解释边界 = Object.freeze([
  '所有差值都是同一模型、同一场景、同一随机流设计下的模型内差异。',
  '差值不是现实世界的因果效应，不是历史反事实的证明，也不是统计因果识别。',
  '干预前轨迹一致只说明模型内前缀相同，不说明干预变量在现实中也独立于其他因素。',
  '轨迹中的首个差异是模型内计算差异，不能自动解释为现实世界的充分因果机制。',
  '干预值越远离基线状态，越接近“极端反事实”；解释时应更谨慎。',
  '单次配对只是一个随机路径；重复配对报告的是模型内差值分布，不是现实抽样分布。',
  '若报告区间，它描述的是指定种子安排下模型内重复的变异，不是现实因果效应的置信区间。',
]);

export const 随机性声明 = Object.freeze({
  单一共享: '基线与分支使用同一条随机流；只有行为体顺序、行动集大小、决策次数和终止时点不变时，前缀才会逐位一致。',
  行为体回合: '每个 (种子, 回合, 行为体id) 决策槽位使用独立派生流；同一槽位在基线与分支中得到同一组随机数。',
});
