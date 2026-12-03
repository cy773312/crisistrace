/**
 * 多主体冲突推演引擎（纯函数）
 *
 * 同一场景 + 同一参数 + 同一种子 → 完全相同的推演记录。
 * 推演结果是一组“建模假设下的可能轨迹”，不是对真实历史的预测或裁决。
 */

import { 钳制, 均值, 最大值, 取整, 正态 } from './rng.js';
import { 创建模型随机数 } from './rngFactory.js';
import { 获取模型版本, 模型版本V2 } from './modelVersion.js';
import {
  创建决策随机数,
  规范化随机流模式,
  随机流模式,
  随机流说明,
} from './randomStreams.js';
import { 威尔逊区间 } from './statistics.js';
import {
  初始化行为体状态,
  初始化信念,
  采集信念,
  构建行为体终态,
  信念敌意,
} from '../agents/actorState.js';
import { 行动顺序, 构建调度信息 } from '../agents/scheduler.js';
import { 计算上下文 } from '../decision/context.js';
import { 生成效用表, 生成决策理由 } from '../decision/scoring.js';
import { 选择行动 } from '../decision/selection.js';
import {
  更新信念,
  默认信念更新模式,
  规范化信念更新模式,
} from '../beliefs/betaBelief.js';
import {
  更新信任,
  默认信任更新模式,
  规范化信任更新模式,
} from '../beliefs/trust.js';
import { 攻击性统计, 计算紧张度 } from '../dynamics/tension.js';
import { 识别互动事件 } from '../interaction/events.js';
import {
  判定结局,
  结局说明表,
  规范化结局阈值,
} from '../dynamics/outcome.js';
import { 是否提前终止 } from '../dynamics/termination.js';
import { 构建互动矩阵 } from '../interaction/protocol.js';
import {
  默认信息模式,
  规范化信息模式,
  信息模式说明,
} from '../information/structure.js';
import { 行动映射, 行动库 } from '../decision/actionSpace.js';
import { 创建追踪器 } from '../tracing/eventRecorder.js';
import { 事件类型, 溯源类型 } from '../tracing/eventTypes.js';
import { 克隆场景 } from './scenarios.js';
import { 断言引擎输入 } from './engineInput.js';

export { 判定结局 } from '../dynamics/outcome.js';

const 默认种子 = 20261030;

/** 将回合映射到时间刻度；没有有效起点时回退为 T+0、T+1…… */
export function 推算回合时间(起点, 每回合天数, 回合) {
  const 天 = Math.max(1, Math.round(Number(每回合天数) || 1));
  const 匹配 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(起点 || '').trim());
  if (!匹配) return `T+${Math.max(0, 回合 - 1)}`;
  const 年值 = Number(匹配[1]);
  const 月值 = Number(匹配[2]);
  const 日值 = Number(匹配[3]);
  if (月值 < 1 || 月值 > 12 || 日值 < 1 || 日值 > 31) {
    return `T+${Math.max(0, 回合 - 1)}`;
  }
  const 日期 = new Date(Date.UTC(年值, 月值 - 1, 日值));
  if (Number.isNaN(日期.getTime())) return `T+${Math.max(0, 回合 - 1)}`;
  日期.setUTCDate(日期.getUTCDate() + (Math.max(1, 回合) - 1) * 天);
  const 年 = 日期.getUTCFullYear();
  const 月 = String(日期.getUTCMonth() + 1).padStart(2, '0');
  const 日 = String(日期.getUTCDate()).padStart(2, '0');
  return `${年}-${月}-${日}`;
}



function 有限数(值, 默认值) {
  const n = Number(值);
  return Number.isFinite(n) ? n : 默认值;
}

/** 选项优先；选项缺失或为 NaN 时回退到场景参数，再回退到默认值。 */
function 取参数(选项值, 场景值, 默认值) {
  if (选项值 === undefined || 选项值 === null || String(选项值).trim() === '') {
    return 有限数(场景值, 默认值);
  }
  const 选项数 = Number(选项值);
  if (Number.isFinite(选项数)) return 选项数;
  return 有限数(场景值, 默认值);
}

function 读取参数(场景, 选项) {
  const p = 场景.parameters || {};
  const 信息模式值 = 选项.信息模式 ?? p.信息模式 ?? 默认信息模式;
  const 信念模式值 = 选项.信念更新模式 ?? p.信念更新模式 ?? 默认信念更新模式;
  const 信任模式值 = 选项.信任模式 ?? p.信任模式 ?? 默认信任更新模式;
  return {
    最大回合: Math.max(3, Math.min(30, Math.round(取参数(选项.最大回合, p.最大回合, 10)))),
    温度: Math.max(0.05, Math.min(1.5, 取参数(选项.温度, p.温度, 0.3))),
    学习率: Math.max(0, Math.min(0.5, 取参数(选项.学习率, p.学习率, 0.12))),
    初始紧张度: 钳制(取参数(选项.初始紧张度, p.初始紧张度, 30), 0, 100),
    初始合作度: 钳制(取参数(选项.初始合作度, p.初始合作度, 0.4), 0, 1),
    信息模式: 规范化信息模式(信息模式值),
    信念更新模式: 规范化信念更新模式(信念模式值),
    信任模式: 规范化信任更新模式(信任模式值),
    结局阈值: 规范化结局阈值(选项.结局阈值 ?? p.结局阈值),
    随机流模式: 规范化随机流模式(选项.随机流模式 ?? p.随机流模式),
    状态快照: 选项.状态快照 === true || p.状态快照 === true,
  };
}

function 规范种子(值) {
  if (值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim() === '')) {
    return 默认种子;
  }
  const n = Number(值);
  return Number.isFinite(n) ? Math.trunc(n) : 默认种子;
}

/**
 * 研究者指定的单点干预：只强制某一回合、某一行为体执行某个行动。
 * 这是“反事实条件”设置，不是模型自动判断，也不改变其他回合的抽样规则。
 */
function 规范干预(干预, 行动集, 状态表, 最大回合) {
  if (!干预 || typeof 干预 !== 'object') return null;
  const 回合 = Math.round(Number(干预.回合));
  if (!Number.isFinite(回合) || 回合 < 1 || 回合 > 最大回合) return null;
  const 行为体id = String(干预.行为体id || '').trim();
  const 行动key = String(干预.行动 || '').trim();
  if (!行为体id || !行动key) return null;
  if (!状态表.some((a) => a.id === 行为体id)) return null;
  if (!行动集.some((a) => a.key === 行动key)) return null;
  return { 回合, 行为体id, 行动: 行动key };
}

/**
 * 扩展干预：支持行动强制、动态状态修改、信息模式变更和规则参数变更。
 * 与旧版单点行动干预分开规范化，避免改变旧记录的字段含义。
 */
function 解析状态路径(路径) {
  const 文本 = String(路径 || '').trim();
  if (文本 === '紧张度') return { 全局: true, 字段: '紧张度' };
  let 匹配 = /^信念矩阵\.([^.]+)\.(alpha|beta)$/.exec(文本);
  if (匹配) return { 字段: '信念矩阵', 对手id: 匹配[1], 子字段: 匹配[2] };
  匹配 = /^信任矩阵\.([^.]+)$/.exec(文本);
  if (匹配) return { 字段: '信任矩阵', 对手id: 匹配[1] };
  if (['信任', '立场值', '累计效用'].includes(文本)) return { 字段: 文本 };
  return { 错误: `不支持的状态路径：${文本}` };
}

function 应用状态修改(状态表, 修改) {
  const 解析 = 解析状态路径(修改?.path);
  if (解析.错误) return { ok: false, 错误: 解析.错误 };
  const 新值 = Number(修改?.value);
  if (!Number.isFinite(新值)) return { ok: false, 错误: `状态修改值不是有限数：${修改?.value}` };
  if (解析.全局) {
    return { ok: true, 全局: true, 路径: '紧张度', 原值: null, 新值 };
  }
  const actor = 状态表.find((a) => a.id === 修改?.actorId);
  if (!actor) return { ok: false, 错误: `行为体不存在：${修改?.actorId}` };

  if (解析.字段 === '信念矩阵') {
    const 信念 = actor.信念矩阵?.[解析.对手id];
    if (!信念 || typeof 信念 !== 'object') {
      return { ok: false, 错误: `信念对象不存在：${actor.id} -> ${解析.对手id}` };
    }
    const 原值 = 信念[解析.子字段];
    信念[解析.子字段] = 新值;
    return { ok: true, 路径: 修改.path, 原值, 新值 };
  }
  if (解析.字段 === '信任矩阵') {
    if (!actor.信任矩阵 || typeof actor.信任矩阵 !== 'object') {
      return { ok: false, 错误: '当前信任模式没有 dyad 信任矩阵' };
    }
    const 原值 = actor.信任矩阵[解析.对手id];
    actor.信任矩阵[解析.对手id] = 新值;
    return { ok: true, 路径: 修改.path, 原值, 新值 };
  }
  const 原值 = actor[解析.字段];
  actor[解析.字段] = 新值;
  return { ok: true, 路径: 修改.path, 原值, 新值 };
}

function 规范扩展干预(干预, 行动集, 状态表, 最大回合) {
  if (!干预 || typeof 干预 !== 'object') return { ok: false, 错误: '扩展干预必须是对象' };
  const 类型 = String(干预.类型 || '').trim();
  const 允许类型 = ['ACTION', 'DYNAMIC_STATE', 'INFORMATION', 'RULE', 'INITIAL_PARAMETER'];
  if (!允许类型.includes(类型)) return { ok: false, 错误: `未知干预类型：${类型 || '(空)'}` };

  const 回合数 = Math.max(1, Math.round(Number(干预.回合) || 1));
  const 回合 = 类型 === 'INITIAL_PARAMETER' ? 1 : Math.min(最大回合, Math.max(1, 回合数));
  const 剩余回合 = Math.max(1, 最大回合 - 回合 + 1);
  const 模式 = 类型 === 'INITIAL_PARAMETER'
    ? 'one_shot'
    : 干预.模式 === 'one_shot' || 干预.模式 === 'sustained'
      ? 干预.模式
      : 类型 === 'DYNAMIC_STATE'
        ? 'one_shot'
        : 'sustained';
  const 持续数 = Math.round(Number(干预.持续));
  const 持续 = 类型 === 'INITIAL_PARAMETER' || 模式 === 'one_shot'
    ? 1
    : Number.isFinite(持续数) && 持续数 > 0
      ? Math.min(剩余回合, 持续数)
      : 剩余回合;

  const 状态修改 = Array.isArray(干预.状态修改)
    ? 干预.状态修改
        .map((修改) => ({
          actorId: String(修改?.actorId || '').trim() || null,
          path: String(修改?.path || '').trim(),
          value: Number(修改?.value),
        }))
        .filter((修改) => 修改.path)
    : [];

  const 参数覆盖 = {};
  if (干预.参数覆盖 && typeof 干预.参数覆盖 === 'object') {
    if (Number.isFinite(Number(干预.参数覆盖.温度))) 参数覆盖.温度 = Number(干预.参数覆盖.温度);
    if (Number.isFinite(Number(干预.参数覆盖.学习率))) 参数覆盖.学习率 = Number(干预.参数覆盖.学习率);
    if (干预.参数覆盖.信息模式) 参数覆盖.信息模式 = 规范化信息模式(干预.参数覆盖.信息模式);
  }

  if (类型 === 'ACTION') {
    const 行为体id = String(干预.行为体id || '').trim();
    const 行动 = String(干预.行动 || '').trim();
    if (!行为体id || !状态表.some((a) => a.id === 行为体id)) {
      return { ok: false, 错误: `行动干预的行为体不存在：${行为体id || '(空)'}` };
    }
    if (!行动 || !行动集.some((a) => a.key === 行动)) {
      return { ok: false, 错误: `行动干预的行动不在行动集内：${行动 || '(空)'}` };
    }
    return {
      ok: true,
      干预: { 类型, 回合, 持续, 模式, 行为体id, 行动, 状态修改: [], 参数覆盖: {}, 说明: String(干预.说明 || '') },
    };
  }

  if (类型 === 'DYNAMIC_STATE') {
    if (!状态修改.length) return { ok: false, 错误: '动态状态干预至少需要一项状态修改' };
    return {
      ok: true,
      干预: { 类型, 回合, 持续, 模式, 行为体id: null, 行动: null, 状态修改, 参数覆盖: {}, 说明: String(干预.说明 || '') },
    };
  }

  if (类型 === 'INFORMATION') {
    if (!参数覆盖.信息模式) return { ok: false, 错误: '信息干预需要指定信息模式' };
    return {
      ok: true,
      干预: { 类型, 回合, 持续, 模式, 行为体id: null, 行动: null, 状态修改: [], 参数覆盖, 说明: String(干预.说明 || '') },
    };
  }

  if (类型 === 'RULE') {
    if (参数覆盖.温度 === undefined && 参数覆盖.学习率 === undefined) {
      return { ok: false, 错误: '规则干预需要指定温度或学习率' };
    }
    return {
      ok: true,
      干预: { 类型, 回合, 持续, 模式, 行为体id: null, 行动: null, 状态修改: [], 参数覆盖, 说明: String(干预.说明 || '') },
    };
  }

  // INITIAL_PARAMETER：应用发生在推演开始前，这里只负责在轨迹中记录。
  return {
    ok: true,
    干预: {
      类型,
      回合: 1,
      持续: 1,
      模式: 'one_shot',
      行为体id: null,
      行动: null,
      状态修改: [],
      参数覆盖: {},
      原始值: Array.isArray(干预.原始值) ? 干预.原始值 : [],
      修改值: Array.isArray(干预.修改值) ? 干预.修改值 : [],
      说明: String(干预.说明 || ''),
    },
  };
}

/** 生成行为体信念/信任的可比较快照，供事件 pre/post 使用。 */
function 信念快照(状态表) {
  return Object.fromEntries(
    状态表.map((s) => [
      s.id,
      {
        信任: 取整(s.信任),
        信任矩阵: s.信任矩阵
          ? Object.fromEntries(Object.entries(s.信任矩阵).map(([id, v]) => [id, 取整(v)]))
          : undefined,
        敌意: Object.fromEntries(
          Object.entries(s.信念矩阵 || {}).map(([id, b]) => [id, 取整(信念敌意(b))]),
        ),
      },
    ]),
  );
}

/** 完整内部状态快照：仅反事实实验启用，用于核对干预前状态与状态恢复。 */
function 完整状态快照(回合, 紧张度, 上轮动作, 状态表) {
  return {
    回合,
    紧张度,
    上轮动作: 上轮动作 ? { ...上轮动作 } : null,
    行为体: 状态表.map((s) => ({
      id: s.id,
      信任: s.信任,
      信任矩阵: s.信任矩阵 ? { ...s.信任矩阵 } : null,
      信念矩阵: Object.fromEntries(
        Object.entries(s.信念矩阵 || {}).map(([id, b]) => [id, { ...b }]),
      ),
      立场值: s.立场值,
      累计效用: s.累计效用,
    })),
  };
}

/**
 * 运行一次完整推演。
 * @param {Object} 场景 场景对象
 * @param {Object} 选项 { 种子, 最大回合, 温度, 学习率, 初始紧张度, 初始合作度,
 *   信息模式, 信念更新模式, 信任模式, 结局阈值, 干预, 追踪 }
 */
export function 运行推演(场景, 选项 = {}) {
  // Direct API entry: reject invalid input rather than silently converting it
  // into a research-meaningful value. The legacy fallback/clamp path remains
  // available only when the caller explicitly asks for it.
  const 输入策略 = 选项 && typeof 选项 === 'object' && !Array.isArray(选项)
    ? 选项.输入策略
    : undefined;
  if (输入策略 !== 'normalize') {
    断言引擎输入(场景, 选项);
  }
  const 参数 = 读取参数(场景, 选项);
  const 种子 = 规范种子(选项.种子);
  const 当前模型版本 = 获取模型版本();
  const rand = 创建模型随机数(种子, 'decision');

  const 可用行动 =
    Array.isArray(场景.行动集) && 场景.行动集.length
      ? 行动库.filter((a) => 场景.行动集.includes(a.key))
      : 行动库;
  const 行动集 = 可用行动.length ? 可用行动 : 行动库;
  const 状态表 = 初始化信念(初始化行为体状态(场景.行为体), 参数.信任模式);
  const 初始快照 = 状态表.map((s) => ({
    id: s.id,
    名称: s.名称,
    简称: s.简称,
    角色: s.角色,
    颜色: s.颜色,
    能力: s.能力,
    决心: s.决心,
    风险容忍: s.风险容忍,
    初始信任: s.初始信任,
    立场: s.立场,
  }));

  let 上一紧张度 = 参数.初始紧张度;
  let 上轮动作 = null;
  const 回合列表 = [];
  const 干预 = 规范干预(选项.干预, 行动集, 状态表, 参数.最大回合);
  const 扩展规范 = 规范扩展干预(选项.扩展干预, 行动集, 状态表, 参数.最大回合);
  const 扩展干预 = 扩展规范.ok ? 扩展规范.干预 : null;
  let 干预已应用 = false;
  const 自定义记录id = String(选项.记录id || '').trim();
  const 记录id = 自定义记录id || (干预
    ? `sim-${场景.id}-${种子}-cf-${干预.回合}-${干预.行为体id}-${干预.行动}`
    : `sim-${场景.id}-${种子}`);
  const 追踪启用 = 选项.追踪 !== false;
  const 追踪器 = 追踪启用
    ? 创建追踪器({ run_id: 记录id, scenario_id: 场景.id, model_version: 当前模型版本 })
    : null;
  let 终止原因 = null;
  let 上一状态转移事件id = null;
  const 状态快照列表 = 参数.状态快照
    ? [完整状态快照(0, 参数.初始紧张度, null, 状态表)]
    : [];
  const 干预应用 = [];
  const 参数时间线 = [];
  let 全局抽样序号 = 0;

  // 初始参数干预在推演开始前已经写入场景副本；这里只记录它，
  // 保证轨迹中能看到“研究者做了什么”，而不把修改伪装成模型内演化。
  if (扩展干预?.类型 === 'INITIAL_PARAMETER' && 追踪器) {
    追踪器.记录({
      event_type: 事件类型.干预,
      round: 1,
      actor_id: null,
      observations: {
        干预类型: 'INITIAL_PARAMETER',
        修改: 扩展干预.修改值,
        原始值: 扩展干预.原始值,
        说明: 扩展干预.说明,
        应用阶段: '推演开始前',
      },
      triggering_conditions: { 研究者设定: true },
      provenance_type: 溯源类型.研究者标注,
    });
    干预应用.push({
      回合: 1,
      类型: 'INITIAL_PARAMETER',
      行为体id: null,
      路径: '初始参数',
      原值: 扩展干预.原始值,
      新值: 扩展干预.修改值,
      模式: 'one_shot',
      持续: 1,
    });
    干预已应用 = true;
  }

  for (let 回合 = 1; 回合 <= 参数.最大回合; 回合++) {
    const 动作列表 = [];
    const 本轮动作 = {};
    const 本轮观察事件 = {};
    const 本轮决策事件 = {};
    const 本轮行动事件 = {};
    const 本轮干预事件 = {};

    // 回合开始时确定本轮生效的扩展干预与有效参数。
    const 扩展活动 = 扩展干预
      && 扩展干预.类型 !== 'INITIAL_PARAMETER'
      && 回合 >= 扩展干预.回合
      && 回合 < 扩展干预.回合 + 扩展干预.持续
      ? 扩展干预
      : null;
    const 本轮参数 = {
      温度: 参数.温度,
      学习率: 参数.学习率,
      信息模式: 参数.信息模式,
    };
    if (扩展活动 && (扩展活动.类型 === 'RULE' || 扩展活动.类型 === 'INFORMATION')) {
      if (扩展活动.参数覆盖.温度 !== undefined) 本轮参数.温度 = 扩展活动.参数覆盖.温度;
      if (扩展活动.参数覆盖.学习率 !== undefined) 本轮参数.学习率 = 扩展活动.参数覆盖.学习率;
      if (扩展活动.参数覆盖.信息模式) 本轮参数.信息模式 = 扩展活动.参数覆盖.信息模式;
    }
    参数时间线.push({
      回合,
      温度: 本轮参数.温度,
      学习率: 本轮参数.学习率,
      信息模式: 本轮参数.信息模式,
    });

    if (
      扩展活动
      && 扩展活动.类型 === 'DYNAMIC_STATE'
      && (扩展活动.模式 === 'sustained' || 回合 === 扩展活动.回合)
    ) {
      const 修改记录 = [];
      const 前紧张度 = 上一紧张度;
      for (const 修改 of 扩展活动.状态修改) {
        const 结果 = 应用状态修改(状态表, 修改);
        if (!结果.ok) continue;
        if (结果.全局) 上一紧张度 = 结果.新值;
        修改记录.push({
          回合,
          类型: 'DYNAMIC_STATE',
          行为体id: 修改.actorId,
          路径: 修改.path,
          原值: 结果.全局 ? 前紧张度 : 结果.原值,
          新值: 结果.新值,
          模式: 扩展活动.模式,
          持续: 扩展活动.持续,
        });
      }
      干预应用.push(...修改记录);
      if (修改记录.length && 追踪器) {
        追踪器.记录({
          event_type: 事件类型.干预,
          round: 回合,
          actor_id: null,
          observations: {
            干预类型: 'DYNAMIC_STATE',
            修改: 修改记录,
            模式: 扩展活动.模式,
            持续: 扩展活动.持续,
            说明: 扩展活动.说明,
          },
          pre_state: { 紧张度: 前紧张度 },
          post_state: { 紧张度: 上一紧张度 },
          state_delta: {},
          triggering_conditions: { 研究者设定: true },
          provenance_type: 溯源类型.研究者标注,
          parent_event_ids: [上一状态转移事件id].filter(Boolean),
        });
      }
    }

    if (扩展活动 && (扩展活动.类型 === 'RULE' || 扩展活动.类型 === 'INFORMATION')) {
      const 变更 = [];
      if (扩展活动.类型 === 'INFORMATION') {
        变更.push({
          路径: '信息模式',
          原值: 参数.信息模式,
          新值: 本轮参数.信息模式,
        });
      } else {
        if (扩展活动.参数覆盖.温度 !== undefined) {
          变更.push({ 路径: '温度', 原值: 参数.温度, 新值: 本轮参数.温度 });
        }
        if (扩展活动.参数覆盖.学习率 !== undefined) {
          变更.push({ 路径: '学习率', 原值: 参数.学习率, 新值: 本轮参数.学习率 });
        }
      }
      const 记录 = 变更.map((项) => ({
        回合,
        类型: 扩展活动.类型,
        行为体id: null,
        ...项,
        模式: 扩展活动.模式,
        持续: 扩展活动.持续,
      }));
      干预应用.push(...记录);
      if (记录.length && 追踪器) {
        追踪器.记录({
          event_type: 事件类型.干预,
          round: 回合,
          actor_id: null,
          observations: {
            干预类型: 扩展活动.类型,
            修改: 记录,
            模式: 扩展活动.模式,
            持续: 扩展活动.持续,
            说明: 扩展活动.说明,
          },
          triggering_conditions: { 研究者设定: true },
          provenance_type: 溯源类型.研究者标注,
          parent_event_ids: [上一状态转移事件id].filter(Boolean),
        });
      }
    }

    for (const actor of 行动顺序(状态表)) {
      const 上下文 = 计算上下文(
        actor,
        状态表,
        上轮动作,
        参数.初始合作度,
        本轮参数.信息模式,
      );
      const 观察事件 = 追踪器?.记录({
        event_type: 事件类型.观察,
        round: 回合,
        actor_id: actor.id,
        observations: 上下文,
        provenance_type: 溯源类型.观察,
        parent_event_ids: [],
      });
      本轮观察事件[actor.id] = 观察事件;
      const 效用表 = 生成效用表(actor, 上下文, 行动集);
      // 即使本回合被研究者干预，也先完成一次正常抽样：这会消耗相同的随机数，
      // 保证干预前的轨迹与基线逐位一致。actor_round 模式下每个决策槽位
      // 使用独立派生流，因此其他槽位的调用顺序变化不会污染本槽位。
      const 随机流 = 创建决策随机数({
        种子,
        回合,
        行为体id: actor.id,
        模式: 参数.随机流模式,
      });
      const 抽样前序号 = 全局抽样序号;
      let 本次抽样数 = 0;
      const 抽样随机 = 随机流.rand
        ? () => {
            本次抽样数 += 1;
            return 随机流.rand();
          }
        : () => {
            本次抽样数 += 1;
            全局抽样序号 += 1;
            return rand();
          };
      const 抽样 = 选择行动(效用表, 本轮参数.温度, 抽样随机);
      const 被扩展干预 = Boolean(
        扩展活动?.类型 === 'ACTION' && 扩展活动.行为体id === actor.id,
      );
      const 被干预 = Boolean(
        (干预 && 干预.回合 === 回合 && 干预.行为体id === actor.id) || 被扩展干预,
      );
      const 强制项 = 被扩展干预
        ? 效用表.find((x) => x.action.key === 扩展活动.行动) || null
        : 被干预
          ? 效用表.find((x) => x.action.key === 干预.行动) || null
          : null;
      const 实际干预 = Boolean(强制项);
      const 选中 = 强制项 || 效用表[抽样.索引];
      if (实际干预) {
        干预已应用 = true;
        干预应用.push({
          回合,
          类型: 'ACTION',
          行为体id: actor.id,
          路径: '行动',
          原值: 效用表[抽样.索引].action.key,
          新值: 选中.action.key,
          原选择概率: 抽样.概率,
          模式: 被扩展干预 ? 扩展活动.模式 : 'one_shot',
          持续: 被扩展干预 ? 扩展活动.持续 : 1,
        });
      }
      本轮动作[actor.id] = 选中.action.key;
      actor.累计效用 = 取整(actor.累计效用 + 选中.效用);

      const 决策前 = 信念快照([actor])[actor.id];
      const 决策事件 = 追踪器?.记录({
        event_type: 事件类型.决策,
        round: 回合,
        actor_id: actor.id,
        decision_rule_id: 'rule:weighted-score-softmax/v1',
        decision_inputs: {
          上下文,
          温度: 本轮参数.温度,
          信息模式: 本轮参数.信息模式,
          信念更新模式: 参数.信念更新模式,
          信任模式: 参数.信任模式,
          角色: actor.角色,
          能力: actor.能力,
          决心: actor.决心,
          风险容忍: actor.风险容忍,
          立场值: actor.立场值,
          利益: actor.利益,
        },
        decision_scores: 效用表.map((x, i) => ({
          action: x.action.key,
          label: x.action.label,
          utility: x.效用,
          probability: 取整(抽样.全部概率[i]),
        })),
        random_draws: {
          种子,
          随机流模式: 参数.随机流模式,
          随机流id: 随机流.流id,
          流种子: 随机流.流种子,
          抽样起始序号: 随机流.rand ? 0 : 抽样前序号,
          抽样数: 本次抽样数,
          gumbel: 抽样.噪声,
          selected_index: 抽样.索引,
        },
        pre_state: 决策前,
        post_state: 决策前,
        state_delta: {},
        observations: 上下文,
        triggering_conditions: { 被干预, 实际干预 },
        provenance_type: 溯源类型.计算,
        parent_event_ids: [观察事件?.event_id].filter(Boolean),
      });
      本轮决策事件[actor.id] = 决策事件;

      const 干预事件 = 实际干预
        ? 追踪器?.记录({
            event_type: 事件类型.干预,
            round: 回合,
            actor_id: actor.id,
            action: 选中.action.key,
            observations: {
              来源: '研究者',
              干预类型: 'ACTION',
              原抽样索引: 抽样.索引,
              原选择行动: 效用表[抽样.索引].action.key,
              原选择概率: 抽样.概率,
              强制行动: 选中.action.key,
              模式: 被扩展干预 ? 扩展活动.模式 : 'one_shot',
              持续: 被扩展干预 ? 扩展活动.持续 : 1,
            },
            triggering_conditions: { 研究者强制: true },
            provenance_type: 溯源类型.研究者标注,
            parent_event_ids: [决策事件?.event_id].filter(Boolean),
          })
        : null;
      本轮干预事件[actor.id] = 干预事件;

      const 选择概率 = 实际干预 ? 1 : 抽样.概率;
      const 行动事件 = 追踪器?.记录({
        event_type: 事件类型.行动,
        round: 回合,
        actor_id: actor.id,
        target_id: null,
        action: 选中.action.key,
        observations: {
          广播: true,
          行动标签: 选中.action.label,
          攻击性: 选中.action.aggression,
          选择概率,
          实际干预,
        },
        pre_state: 决策前,
        post_state: 决策前,
        state_delta: {},
        triggering_conditions: { 选择概率, 实际干预 },
        provenance_type: 实际干预 ? 溯源类型.研究者标注 : 溯源类型.规则触发,
        parent_event_ids: [决策事件?.event_id, 干预事件?.event_id].filter(Boolean),
        related_event_ids: [干预事件?.event_id].filter(Boolean),
      });
      本轮行动事件[actor.id] = 行动事件;

      动作列表.push({
        行为体id: actor.id,
        名称: actor.名称,
        简称: actor.简称,
        颜色: actor.颜色,
        角色: actor.角色,
        行动: 选中.action.key,
        行动标签: 选中.action.label,
        攻击性: 选中.action.aggression,
        感知威胁: 上下文.威胁,
        决策类型: '有限理性 · 加权评分 + softmax 抽样',
        行动类别: 选中.action.类别,
        目标对象: 选中.action.目标对象,
        理论含义: 选中.action.理论含义,
        上下文,
        选择概率,
        效用: 选中.效用,
        分解: 选中.分解,
        权重: 选中.权重,
        权重来源: 选中.权重来源,
        理由: 生成决策理由(选中.分解, 上下文.威胁),
        干预: 实际干预 ? true : undefined,
        原选择概率: 实际干预 ? 抽样.概率 : undefined,
        候选效用: 效用表.map((x, i) => ({
          行动: x.action.key,
          标签: x.action.label,
          效用: x.效用,
          概率: 取整(抽样.全部概率[i]),
        })),
      });
    }

    const 统计 = 攻击性统计(动作列表);
    const 紧张度 = 计算紧张度(上一紧张度, 统计);
    const 互动 = 识别互动事件(动作列表, 上一紧张度, 紧张度);
    // 互动矩阵使用决策时的信念/信任，记录“谁如何看谁”，不参与计算。
    const 互动矩阵 = 构建互动矩阵(动作列表, 状态表);
    const 行动事件列表 = Object.values(本轮行动事件).filter(Boolean);
    const 行动事件id列表 = 行动事件列表.map((e) => e.event_id);

    const 环境事件 = 追踪器?.记录({
      event_type: 事件类型.环境,
      round: 回合,
      observations: { 攻击性统计: 统计, 互动事件: 互动 },
      pre_state: { 紧张度: 上一紧张度 },
      post_state: { 紧张度 },
      state_delta: { 紧张度: 取整(紧张度 - 上一紧张度, 2) },
      triggering_conditions: { 惯性: 0.55, 共振阈值: '最高>=0.62且平均>=0.5；最高<=0.2；平均<=0.25' },
      provenance_type: 溯源类型.规则触发,
      parent_event_ids: 行动事件id列表,
      related_event_ids: 行动事件id列表,
    });

    const 互动事件 = 互动.length
      ? 追踪器?.记录({
          event_type: 事件类型.互动,
          round: 回合,
          observations: { 互动 },
          triggering_conditions: { 规则: '互动事件识别' },
          provenance_type: 溯源类型.规则触发,
          parent_event_ids: 行动事件id列表,
          related_event_ids: 行动事件id列表,
        })
      : null;

    const 更新前快照 = 信念快照(状态表);
    // 观察本轮行动后更新信念与信任，供下一回合决策使用。
    更新信念(状态表, 本轮动作, 本轮参数.学习率, 参数.信念更新模式);
    更新信任(状态表, 本轮动作, 本轮参数.学习率, 参数.信任模式);
    const 更新后快照 = 信念快照(状态表);

    const 信念更新事件 = [];
    for (const actor of 状态表) {
      const 前 = 更新前快照[actor.id];
      const 后 = 更新后快照[actor.id];
      if (!前 || !后) continue;
      const e = 追踪器?.记录({
        event_type: 事件类型.信念更新,
        round: 回合,
        actor_id: actor.id,
        observations: {
          本轮动作: { ...本轮动作 },
          学习率: 本轮参数.学习率,
          信念更新模式: 参数.信念更新模式,
          信任模式: 参数.信任模式,
        },
        pre_state: 前,
        post_state: 后,
        state_delta: {
          信任: 取整(后.信任 - 前.信任),
          敌意: Object.fromEntries(
            Object.keys(后.敌意 || {}).map((id) => [id, 取整((后.敌意[id] || 0) - (前.敌意[id] || 0))]),
          ),
        },
        triggering_conditions: { 规则: 'Beta 信念 / RW 信任更新' },
        provenance_type: 溯源类型.数据依赖,
        parent_event_ids: 行动事件id列表,
        related_event_ids: 行动事件id列表,
      });
      if (e) 信念更新事件.push(e);
    }

    const 状态转移事件 = 追踪器?.记录({
      event_type: 事件类型.状态转移,
      round: 回合,
      observations: { 互动, 攻击性统计: 统计 },
      pre_state: { 紧张度: 上一紧张度, 行为体: 更新前快照 },
      post_state: { 紧张度, 行为体: 更新后快照 },
      state_delta: { 紧张度: 取整(紧张度 - 上一紧张度, 2) },
      triggering_conditions: { 规则: '回合末统一更新' },
      provenance_type: 溯源类型.计算,
      parent_event_ids: [环境事件?.event_id, ...信念更新事件.map((e) => e.event_id)].filter(Boolean),
      related_event_ids: [互动事件?.event_id, ...行动事件id列表].filter(Boolean),
    });
    上一状态转移事件id = 状态转移事件?.event_id || 上一状态转移事件id;

    回合列表.push({
      回合,
      时间: 推算回合时间(场景.时间起点, 场景.每回合天数, 回合),
      紧张度,
      紧张度变化: 取整(紧张度 - 上一紧张度, 2),
      攻击性: 统计,
      动作: 动作列表,
      互动,
      互动矩阵,
      信念: 采集信念(状态表),
    });

    if (参数.状态快照) {
      状态快照列表.push(完整状态快照(回合, 紧张度, 本轮动作, 状态表));
    }

    上轮动作 = 本轮动作;
    上一紧张度 = 紧张度;

    // 危机失控时提前终止，避免无意义的持续升级。
    if (是否提前终止(回合, 紧张度)) {
      终止原因 = '提前终止：紧张度>=96 且回合>=3';
      break;
    }
  }

  const 最终紧张度 = 回合列表.length ? 回合列表[回合列表.length - 1].紧张度 : 参数.初始紧张度;
  const 峰值紧张度 = 回合列表.length ? 最大值(回合列表.map((t) => t.紧张度)) : 参数.初始紧张度;
  const 结局 = 判定结局(回合列表, 最终紧张度, 参数.结局阈值);
  if (!终止原因) 终止原因 = `达到最大回合（${回合列表.length}）`;

  const 终止事件 = 追踪器?.记录({
    event_type: 事件类型.终止,
    round: 回合列表.length,
    observations: {
      原因: 终止原因,
      回合数: 回合列表.length,
      最大回合: 参数.最大回合,
    },
    pre_state: { 紧张度: 最终紧张度 },
    post_state: { 结局, 最终紧张度 },
    state_delta: {},
    triggering_conditions: { 终止规则: '最大回合或紧张度>=96且回合>=3' },
    provenance_type: 溯源类型.规则触发,
    parent_event_ids: [上一状态转移事件id].filter(Boolean),
  });

  // 场景级行动别名：底层行动键不变，只替换界面与导出中的标签。
  const 行动别名 = 场景.行动别名 || {};
  for (const 回合 of 回合列表) {
    for (const 动作 of 回合.动作) {
      const 别 = 行动别名[动作.行动];
      if (别?.标签) 动作.行动标签 = 别.标签;
      动作.候选效用 = 动作.候选效用.map((c) => {
        const 别项 = 行动别名[c.行动];
        return 别项?.标签 ? { ...c, 标签: 别项.标签 } : c;
      });
    }
  }

  // 转折点：紧张度变化绝对值最大的回合。
  let 转折回合 = 1;
  let 最大变化 = 0;
  for (const t of 回合列表) {
    if (Math.abs(t.紧张度变化) > 最大变化) {
      最大变化 = Math.abs(t.紧张度变化);
      转折回合 = t.回合;
    }
  }

  const 行为体终态 = 构建行为体终态(状态表);

  const 旧干预记录 =
    干预 && 干预已应用
      ? {
          回合: 干预.回合,
          行为体id: 干预.行为体id,
          行动: 干预.行动,
          行动标签: 行动别名[干预.行动]?.标签 || 行动映射[干预.行动]?.label || 干预.行动,
          来源: '研究者',
        }
      : null;

  const 扩展干预记录 =
    扩展干预 && 干预已应用
      ? {
          类型: 扩展干预.类型,
          回合: 扩展干预.回合,
          行为体id: 扩展干预.行为体id,
          行动: 扩展干预.行动,
          行动标签: 扩展干预.行动
            ? 行动别名[扩展干预.行动]?.标签
              || 行动映射[扩展干预.行动]?.label
              || 扩展干预.行动
            : null,
          模式: 扩展干预.模式,
          持续: 扩展干预.持续,
          状态修改: 扩展干预.状态修改,
          参数覆盖: 扩展干预.参数覆盖,
          说明: 扩展干预.说明,
          来源: '研究者',
        }
      : null;

  const 干预记录 = 旧干预记录 || 扩展干预记录;

  return {
    记录id,
    场景id: 场景.id,
    场景名称: 场景.name,
    种子,
    模型版本: 当前模型版本,
    参数,
    随机流: {
      模式: 参数.随机流模式,
      说明: 随机流说明[参数.随机流模式],
      随机数算法: 当前模型版本 === 模型版本V2
        ? 'xoshiro128**+splitmix64/v2'
        : 'xorshift32-variant/v1',
      每决策抽样数: 行动集.length,
      行为体数: 状态表.length,
    },
    信息结构: {
      模式: 参数.信息模式,
      说明: 信息模式说明[参数.信息模式],
    },
    初始状态: 初始快照,
    回合: 回合列表,
    结局: {
      标签: 结局,
      说明: 结局说明表[结局] || '',
      描述性标记: 'descriptive_threshold_partition',
      描述性说明: '结局标签是固定阈值下的描述性分区，不是预测、均衡或历史结局。',
      最终紧张度,
      峰值紧张度,
      初始紧张度: 参数.初始紧张度,
      转折回合,
      时间起点: 场景.时间起点,
      每回合天数: 场景.每回合天数,
      反事实: Boolean(干预记录),
      阈值: 参数.结局阈值,
    },
    干预: 干预记录,
    调度: 构建调度信息(状态表),
    行为体终态,
    事件: 追踪器?.全部() || [],
    追踪: {
      模型版本: 当前模型版本,
      启用: 追踪启用,
      事件数: 追踪器?.全部().length || 0,
      终止事件id: 终止事件?.event_id || null,
    },
    ...(参数时间线.length ? { 参数时间线 } : {}),
    ...(状态快照列表.length ? { 状态快照: 状态快照列表 } : {}),
    ...(干预应用.length ? { 干预应用 } : {}),
    ...(扩展干预 ? {
      扩展干预: {
        类型: 扩展干预.类型,
        回合: 扩展干预.回合,
        持续: 扩展干预.持续,
        模式: 扩展干预.模式,
        行为体id: 扩展干预.行为体id,
        行动: 扩展干预.行动,
        状态修改: 扩展干预.状态修改,
        参数覆盖: 扩展干预.参数覆盖,
        说明: 扩展干预.说明,
      },
    } : {}),
    场景快照: 克隆场景(场景),
  };
}

/**
 * 蒙特卡洛：对行为体参数做小幅随机扰动，统计结局分布。
 * 扰动代表研究者对参数估计的不确定性，不改变模型结构。
 */
export function 运行蒙特卡洛(场景, 选项 = {}) {
  const 次数值 = Number(选项.次数);
  const 次数缺失 =
    选项.次数 === undefined ||
    选项.次数 === null ||
    String(选项.次数).trim() === '' ||
    !Number.isFinite(次数值);
  const 次数 = 次数缺失
    ? 200
    : Math.max(10, Math.min(2000, Math.round(次数值)));
  const 基础种子 = 规范种子(选项.种子);
  const 抖动 = 钳制(取参数(选项.抖动, 0.1, 0.1), 0, 0.4);

  const 分布 = {};
  const 最终紧张度 = [];
  const 峰值 = [];
  const 回合数 = [];
  const 轨迹 = [];

  for (let i = 0; i < 次数; i++) {
    const rand = 创建模型随机数(基础种子 + i * 7919, 'parameter');
    const 变体 = 克隆场景(场景);
    for (const actor of 变体.行为体) {
      actor.决心 = 取整(钳制(actor.决心 + 正态(rand) * 抖动), 3);
      actor.风险容忍 = 取整(钳制(actor.风险容忍 + 正态(rand) * 抖动), 3);
      actor.初始信任 = 取整(钳制(actor.初始信任 + 正态(rand) * 抖动), 3);
      actor.能力 = 取整(钳制(actor.能力 + 正态(rand) * 抖动 * 0.5), 3);
      actor.立场 = 取整(钳制(actor.立场 + 正态(rand) * 抖动 * 30, 0, 100), 2);
    }
    const 记录 = 运行推演(变体, { 种子: 基础种子 + i * 104729, 追踪: false });
    分布[记录.结局.标签] = (分布[记录.结局.标签] || 0) + 1;
    最终紧张度.push(记录.结局.最终紧张度);
    峰值.push(记录.结局.峰值紧张度);
    回合数.push(记录.回合.length);
    if (i < 30) 轨迹.push(记录.回合.map((t) => t.紧张度));
  }

  const 结局分布 = Object.entries(分布)
    .map(([标签, 计数]) => ({ 标签, 次数: 计数, 占比: 取整(计数 / 次数, 4) }))
    .sort((a, b) => b.次数 - a.次数);

  // “升级概率”只统计明确的冲突升级；“持续对抗”单列，避免把僵持误读为升级。
  const 升级次数 = 分布['冲突升级'] || 0;
  const 未降级次数 = 升级次数 + (分布['持续对抗'] || 0);

  return {
    次数,
    抖动,
    种子: 基础种子,
    结局分布,
    升级次数,
    未降级次数,
    升级概率: 取整(升级次数 / 次数, 4),
    未降级概率: 取整(未降级次数 / 次数, 4),
    升级频率置信区间: 威尔逊区间(升级次数, 次数),
    未降级频率置信区间: 威尔逊区间(未降级次数, 次数),
    平均最终紧张度: 取整(均值(最终紧张度), 2),
    平均峰值紧张度: 取整(均值(峰值), 2),
    平均回合数: 取整(均值(回合数), 2),
    轨迹示例: 轨迹,
    警告: [
      '本视图为旧实现：参数独立抽样，无相关结构；正态抽样后硬截断；均值未报告 MCSE；第 0 次参数流与模拟流使用相同基础种子。',
      ...(升级次数 < 10 ? [`升级次数 ${升级次数} < 10；Wilson 区间较宽，低频结局估计不精确。`] : []),
      ...(未降级次数 < 10 ? [`未降级次数 ${未降级次数} < 10；Wilson 区间较宽。`] : []),
    ],
  };
}

/**
 * 单因素敏感性分析：逐一改变某个行为体的某个属性 ±0.1，
 * 观察“冲突升级概率”相对基线的变化。
 */
export function 敏感性分析(场景, 选项 = {}) {
  const 次数值 = Number(选项.次数);
  const 次数缺失 =
    选项.次数 === undefined ||
    选项.次数 === null ||
    String(选项.次数).trim() === '' ||
    !Number.isFinite(次数值);
  const 次数 = 次数缺失
    ? 80
    : Math.max(20, Math.min(300, Math.round(次数值)));
  const 种子 = 规范种子(选项.种子);
  const 基线 = 运行蒙特卡洛(场景, { 次数, 种子, 抖动: 0 });

  const 属性列表 = ['决心', '风险容忍', '初始信任'];
  const 结果 = [];

  for (const actor of 场景.行为体) {
    for (const 属性 of 属性列表) {
      for (const 方向 of [1, -1]) {
        const 变体 = 克隆场景(场景);
        const 目标 = 变体.行为体.find((a) => a.id === actor.id);
        const 原值 = 钳制(目标[属性], 0, 1);
        const 新值 = 钳制(原值 + 方向 * 0.1, 0, 1);
        目标[属性] = 取整(新值, 3);
        const 实际变化 = 新值 - 原值;
        const mc = 运行蒙特卡洛(变体, { 次数, 种子, 抖动: 0 });
        结果.push({
          行为体: actor.名称,
          属性,
          变化: `${实际变化 >= 0 ? '+' : '−'}${Math.abs(实际变化).toFixed(2)}`,
          升级概率: mc.升级概率,
          变化量: 取整(mc.升级概率 - 基线.升级概率, 4),
        });
      }
    }
  }

  结果.sort((a, b) => Math.abs(b.变化量) - Math.abs(a.变化量));
  return {
    次数,
    基线升级概率: 基线.升级概率,
    结果: 结果.slice(0, 8),
  };
}
