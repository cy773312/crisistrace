/**
 * 不确定性分析的常量与解释边界。
 *
 * 本模块把“随机性”拆成四类，避免把模型内随机性、参数不确定性、
 * 结构不确定性和蒙特卡洛抽样误差压成一个“抖动强度”。
 */

export const 不确定性schema = 'crisistrace-uncertainty/v1';
export const 抽样设计schema = 'crisistrace-sampling-design/v1';
export const 蒙特卡洛schema = 'crisistrace-monte-carlo/v1';
export const 不确定性分解schema = 'crisistrace-uncertainty-decomposition/v1';
export const 稳定性schema = 'crisistrace-sampling-stability/v1';
export const 局部敏感性schema = 'crisistrace-local-sensitivity/v1';
export const 莫里斯schema = 'crisistrace-morris/v1';
export const 索博尔评估schema = 'crisistrace-sobol-feasibility/v1';
export const MCMC评估schema = 'crisistrace-mcmc-feasibility/v1';

export const 不确定性类型 = Object.freeze({
  模型内部随机性: 'MODEL_STOCHASTICITY',
  参数不确定性: 'PARAMETER_UNCERTAINTY',
  结构不确定性: 'STRUCTURAL_UNCERTAINTY',
  蒙特卡洛误差: 'MONTE_CARLO_ERROR',
});

export const 不确定性说明 = Object.freeze({
  [不确定性类型.模型内部随机性]:
    '同一参数、同一初始状态下，softmax/Gumbel-max 抽样与随机流带来的轨迹差异。',
  [不确定性类型.参数不确定性]:
    '研究者对行为体参数或模型参数取值的未知；由显式抽样设计表示。',
  [不确定性类型.结构不确定性]:
    '模型方程、信息结构、更新规则、结局阈值等结构设定的差异。',
  [不确定性类型.蒙特卡洛误差]:
    '用有限次重复估计某个模型内统计量时产生的抽样误差，随重复次数增加而下降。',
});

export const 参数分布类型 = Object.freeze({
  固定: 'fixed',
  均匀: 'uniform',
  截断正态: 'truncated_normal',
  Beta: 'beta',
  离散联合: 'discrete_joint',
});

export const 抽样策略 = Object.freeze({
  独立随机: 'random',
  拉丁超立方: 'lhs',
});

export const 独立性声明 = Object.freeze({
  显式独立: 'assumed_independent',
  联合分布: 'joint_distribution',
  高斯Copula: 'gaussian_copula',
});

export const 指标类型 = Object.freeze({
  模拟升级频率: 'simulated_escalation_frequency',
  平均最终紧张度: 'mean_final_tension',
  平均峰值紧张度: 'mean_peak_tension',
  平均回合数: 'mean_rounds',
  中位最终紧张度: 'median_final_tension',
});

export const 指标说明 = Object.freeze({
  [指标类型.模拟升级频率]: '在给定模型、参数抽样设计和种子安排下，结局标签为“冲突升级”的重复比例。',
  [指标类型.平均最终紧张度]: '重复运行最终紧张度的均值。',
  [指标类型.平均峰值紧张度]: '重复运行峰值紧张度的均值。',
  [指标类型.平均回合数]: '重复运行回合数的均值。',
  [指标类型.中位最终紧张度]: '重复运行最终紧张度的中位数。',
});

export const 解释边界 = Object.freeze([
  '所有频率都是在给定模型、参数分布、种子安排和重复次数下的模拟频率。',
  '模拟升级频率不是现实国际危机发生战争的客观概率。',
  '参数分布是研究者设定的，不是从现实数据估计的后验分布。',
  '蒙特卡洛标准误只描述有限重复带来的估计不确定性。',
  '局部敏感性不是全局变量重要性；Morris 筛选不是方差分解。',
  '结构不确定性不能通过加大参数扰动来代表。',
  '没有经验数据、似然函数和可识别参数时，不引入 MCMC。',
]);

export const 统计对象说明 =
  '统计对象是“当前模型 + 当前参数抽样设计 + 当前种子安排”下的重复运行集合，不是现实危机总体。';
