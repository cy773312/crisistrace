/**
 * 模型内反事实实验模块的公共入口。
 *
 * 所有函数都是纯函数；模块不自动选择干预、不自动生成理论理由、
 * 不判断现实因果效应，也不把模拟差值当作经验验证。
 */

export {
  反事实schema,
  干预schema,
  基线schema,
  分支schema,
  比较schema,
  配对schema,
  干预类型,
  干预类型说明,
  干预模式,
  干预模式说明,
  应用阶段,
  比较状态,
  比较状态说明,
  指标键,
  解释边界,
  随机性声明,
} from './constants.js';

export {
  干预变量清单,
  规范化干预,
  验证干预,
  从基准读取原值,
  应用初始参数修改,
  编译引擎干预,
  序列化干预,
} from './intervention.js';

export {
  运行基准,
  快照指纹,
} from './baseline.js';

export {
  运行分支,
  运行无干预分支,
} from './branch.js';

export {
  比较运行,
  首个分歧,
  轨迹对照,
} from './compare.js';

export {
  运行配对实验,
} from './paired.js';

export {
  序列化比较,
  序列化配对,
  生成比较Markdown,
  生成配对Markdown,
} from './serialization.js';

export {
  稳定序列化,
  稳定哈希,
  短哈希,
} from './stable.js';

export {
  随机流模式,
  规范化随机流模式,
  派生流种子,
  创建决策随机数,
  随机流说明,
} from '../logic/randomStreams.js';
