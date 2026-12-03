/**
 * 分支运行与干预前前缀校验（纯函数）
 *
 * 分支从与基线相同的场景和种子出发；在干预时点之前，引擎执行完全相同的
 * 决策和状态更新。分支运行完成后，本模块逐回合比较干预前快照指纹，
 * 确认“干预前轨迹一致”不是口头声明，而是可核查的记录。
 */

import { 运行推演 } from '../logic/simulation.js';
import { 规范化随机流模式 } from '../logic/randomStreams.js';
import { 模型版本 } from '../tracing/eventTypes.js';
import { 分支schema, 干预类型 } from './constants.js';
import { 快照指纹 } from './baseline.js';
import {
  验证干预,
  应用初始参数修改,
  编译引擎干预,
} from './intervention.js';
import { 短哈希 } from './stable.js';

function 值相同(a, b) {
  if (typeof a === 'number' || typeof b === 'number') {
    const x = Number(a);
    const y = Number(b);
    if (Number.isFinite(x) && Number.isFinite(y)) return Math.abs(x - y) <= 1e-9;
  }
  return String(a) === String(b);
}

function 比较前缀(基准, 分支记录, 干预) {
  if (干预.intervention_type === 干预类型.初始参数) {
    return {
      比较回合数: 0,
      一致: true,
      首个不一致回合: null,
      说明: '初始参数干预在推演开始前应用；第 1 回合起就可能不同，因此不比较前缀。',
    };
  }
  const 截止 = Math.max(0, 干预.intervention_round - 1);
  if (截止 === 0) {
    return {
      比较回合数: 0,
      一致: true,
      首个不一致回合: null,
      说明: '干预发生在第 1 回合，没有可比较的干预前回合。',
    };
  }
  const 基线 = new Map((基准.fingerprints || []).map((f) => [f.回合, f.指纹]));
  const 分支 = new Map(
    (分支记录.状态快照 || []).map((s) => [s.回合, 快照指纹(s)]),
  );
  for (let 回合 = 1; 回合 <= 截止; 回合 += 1) {
    if (!基线.has(回合) || !分支.has(回合)) {
      return {
        比较回合数: 回合 - 1,
        一致: false,
        首个不一致回合: 回合,
        说明: `第 ${回合} 回合缺少状态快照，无法证明干预前轨迹一致。`,
        基线指纹: 基线.get(回合) || null,
        分支指纹: 分支.get(回合) || null,
      };
    }
    if (基线.get(回合) !== 分支.get(回合)) {
      return {
        比较回合数: 回合 - 1,
        一致: false,
        首个不一致回合: 回合,
        说明: `第 ${回合} 回合的状态快照与基线不一致。`,
        基线指纹: 基线.get(回合),
        分支指纹: 分支.get(回合),
      };
    }
  }
  return {
    比较回合数: 截止,
    一致: true,
    首个不一致回合: null,
    说明: `第 1–${截止} 回合的状态快照与基线逐位一致。`,
  };
}

function 校验应用记录(干预, 分支记录) {
  const 应用 = Array.isArray(分支记录.干预应用) ? 分支记录.干预应用 : [];
  if (!应用.length) {
    return { 通过: false, 错误: ['分支运行没有记录任何干预应用'], 明细: [] };
  }
  const 错误 = [];
  const 明细 = [];
  for (const 变更 of 干预.changes) {
    const 目标 = 变更.目标;
    const 相关 = 应用.filter((项) => {
      if (干预.intervention_type === 干预类型.初始参数) return 项.类型 === 'INITIAL_PARAMETER';
      if (目标.variable === '行动') {
        return 项.类型 === 'ACTION' && 项.行为体id === 目标.actor_id;
      }
      if (目标.variable === '信息模式') return 项.路径 === '信息模式';
      return 项.路径 === 目标.path
        && (目标.actor_id ? 项.行为体id === 目标.actor_id : true);
    });
    if (!相关.length) {
      错误.push(`没有找到 ${目标.path} 的干预应用记录`);
      continue;
    }
    const 首项 = 相关[0];
    let 应用原值 = 首项.原值;
    let 应用新值 = 首项.新值;
    if (干预.intervention_type === 干预类型.初始参数) {
      const 匹配 = (列表) => (Array.isArray(列表) ? 列表 : []).find(
        (项) => 项?.variable === 目标.variable
          && (项?.actor_id || null) === (目标.actor_id || null),
      );
      应用原值 = 匹配(首项.原值)?.value;
      应用新值 = 匹配(首项.新值)?.value;
    }
    if (!值相同(应用原值, 变更.original_value)) {
      错误.push(
        `${目标.path} 的应用原值 ${应用原值} 与干预声明 ${变更.original_value} 不一致`,
      );
    }
    if (!值相同(应用新值, 变更.modified_value)) {
      错误.push(
        `${目标.path} 的应用新值 ${应用新值} 与干预声明 ${变更.modified_value} 不一致`,
      );
    }
    明细.push({
      path: 目标.path,
      回合: 首项.回合,
      原值: 应用原值,
      新值: 应用新值,
      一致: 值相同(应用原值, 变更.original_value) && 值相同(应用新值, 变更.modified_value),
    });
  }
  return { 通过: 错误.length === 0, 错误, 明细 };
}

/**
 * 运行一个“无干预”分支，用于验证同一场景、同一种子、同一随机流设计下
 * 分支是否与基线逐位一致。它不创建干预，也不改变任何状态。
 */
export function 运行无干预分支(场景, 基准, 选项 = {}) {
  if (!基准?.record) {
    return {
      schema: 分支schema,
      branch_run_id: null,
      baseline_run_id: 基准?.baseline_run_id || null,
      intervention: null,
      record: null,
      prefix_check: null,
      application_check: null,
      comparable: false,
      errors: ['缺少基准运行记录'],
      warnings: [],
    };
  }
  const 随机流模式 = 规范化随机流模式(
    选项.随机流模式 ?? 基准.random_stream_mode,
  );
  const branch_run_id = `noop-${基准.baseline_run_id}`;
  const record = 运行推演(场景, {
    ...(基准.run_options || {}),
    种子: 基准.seed,
    随机流模式,
    状态快照: true,
    追踪: true,
    记录id: branch_run_id,
  });
  const 基线 = new Map((基准.fingerprints || []).map((f) => [f.回合, f.指纹]));
  const 分支 = new Map(
    (record.状态快照 || []).map((s) => [s.回合, 快照指纹(s)]),
  );
  const 共同回合 = Math.max(0, Math.min(
    (基准.record.回合 || []).length,
    (record.回合 || []).length,
  ));
  const 不一致 = [];
  for (let 回合 = 1; 回合 <= 共同回合; 回合 += 1) {
    if (基线.get(回合) !== 分支.get(回合)) 不一致.push(回合);
  }
  return {
    schema: 分支schema,
    branch_run_id,
    baseline_run_id: 基准.baseline_run_id,
    model_version: 模型版本,
    scenario_id: 基准.scenario_id,
    seed: 基准.seed,
    random_stream_mode: 随机流模式,
    intervention: null,
    record,
    prefix_check: {
      比较回合数: 共同回合,
      一致: 不一致.length === 0,
      首个不一致回合: 不一致[0] ?? null,
      说明: 不一致.length
        ? '无干预分支与基线不一致；请检查随机流或模型版本。'
        : `第 1–${共同回合} 回合的状态快照与基线逐位一致。`,
    },
    application_check: { 通过: true, 错误: [], 明细: [] },
    comparable: 不一致.length === 0,
    errors: 不一致.length ? ['无干预分支与基线不一致'] : [],
    warnings: [],
  };
}

/**
 * 运行一个分支。
 * @param {Object} 场景
 * @param {Object} 基准 运行基准 的返回值
 * @param {Object} 干预输入 研究者输入的干预
 * @param {Object} 选项 覆盖随机流模式等；默认继承基线
 */
export function 运行分支(场景, 基准, 干预输入, 选项 = {}) {
  const 错误 = [];
  const 警告 = [];
  if (!基准?.record) {
    错误.push('缺少基准运行记录');
    return {
      schema: 分支schema,
      branch_run_id: null,
      baseline_run_id: 基准?.baseline_run_id || null,
      intervention: null,
      record: null,
      prefix_check: null,
      application_check: null,
      comparable: false,
      errors: 错误,
      warnings: 警告,
    };
  }

  const 干预验证 = 验证干预(
    {
      ...干预输入,
      baseline_run_id: 干预输入?.baseline_run_id || 基准.baseline_run_id,
    },
    { 场景, 基准 },
  );
  错误.push(...干预验证.errors);
  警告.push(...干预验证.warnings);
  if (!干预验证.ok) {
    return {
      schema: 分支schema,
      branch_run_id: null,
      baseline_run_id: 基准.baseline_run_id,
      intervention: 干预验证.intervention,
      record: null,
      prefix_check: null,
      application_check: null,
      comparable: false,
      errors: 错误,
      warnings: 警告,
    };
  }
  const 干预 = 干预验证.intervention;

  if (干预.baseline_run_id !== 基准.baseline_run_id) {
    错误.push(
      `干预声明的 baseline_run_id=${干预.baseline_run_id} 与当前基线 ${基准.baseline_run_id} 不一致`,
    );
  }

  const 随机流模式 = 规范化随机流模式(
    选项.随机流模式 ?? 基准.random_stream_mode,
  );
  let 运行场景 = 场景;
  if (干预.intervention_type === 干预类型.初始参数) {
    const 应用 = 应用初始参数修改(场景, 干预);
    if (!应用.ok) 错误.push(应用.错误);
    else 运行场景 = 应用.场景;
  }
  if (错误.length) {
    return {
      schema: 分支schema,
      branch_run_id: null,
      baseline_run_id: 基准.baseline_run_id,
      intervention: 干预,
      record: null,
      prefix_check: null,
      application_check: null,
      comparable: false,
      errors: 错误,
      warnings: 警告,
    };
  }

  const 引擎编译 = 编译引擎干预(干预);
  if (!引擎编译.ok) {
    return {
      schema: 分支schema,
      branch_run_id: null,
      baseline_run_id: 基准.baseline_run_id,
      intervention: 干预,
      record: null,
      prefix_check: null,
      application_check: null,
      comparable: false,
      errors: [...错误, 引擎编译.错误],
      warnings: 警告,
    };
  }

  const branch_run_id = `cf-${基准.baseline_run_id}-${短哈希({
    intervention_id: 干预.intervention_id,
    changes: 干预.changes,
  })}`;
  const 基线选项 = { ...(基准.run_options || {}) };
  if (干预.intervention_type === 干预类型.初始参数) {
    for (const 变更 of 干预.changes) {
      if (['温度', '学习率', '初始紧张度', '初始合作度', '最大回合'].includes(变更.目标.variable)) {
        delete 基线选项[变更.目标.variable];
      }
    }
  }
  const record = 运行推演(运行场景, {
    ...基线选项,
    种子: 基准.seed,
    随机流模式,
    状态快照: true,
    追踪: true,
    记录id: branch_run_id,
    扩展干预: 引擎编译.干预,
  });

  const 前缀 = 比较前缀(基准, record, 干预);
  if (!前缀.一致) {
    警告.push('干预前轨迹与基线不一致；后续差异不能归因于干预。');
  }
  const 应用核对 = 校验应用记录(干预, record);
  if (!应用核对.通过) {
    错误.push(...应用核对.错误);
  }
  if (record.回合.length !== 基准.record.回合.length) {
    警告.push(
      `分支运行 ${record.回合.length} 回合，基线 ${基准.record.回合.length} 回合；跨长度比较必须截断到共同回合。`,
    );
  }
  if (干预.intervention_type === 干预类型.行动) {
    const 变更 = 干预.changes.find((c) => c.目标.variable === '行动');
    const 基线动作 = 基准.record.回合?.[干预.intervention_round - 1]?.动作
      ?.find((a) => a.行为体id === 变更?.目标.actor_id);
    if (基线动作 && 值相同(基线动作.行动, 变更.modified_value)) {
      警告.push('被强制行动与基线在该回合的行动相同；该行动干预没有改变行动路径。');
    }
  }

  return {
    schema: 分支schema,
    branch_run_id,
    baseline_run_id: 基准.baseline_run_id,
    model_version: 模型版本,
    scenario_id: 基准.scenario_id,
    seed: 基准.seed,
    random_stream_mode: 随机流模式,
    intervention: 干预,
    record,
    prefix_check: 前缀,
    application_check: 应用核对,
    comparable: 错误.length === 0 && 前缀.一致 && 应用核对.通过,
    errors: 错误,
    warnings: 警告,
  };
}
