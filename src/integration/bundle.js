/**
 * Phase 3.10 — Research Bundle 构建、校验与恢复。
 *
 * Research Bundle 是 CrisisTrace 的统一研究对象：它把场景、推演、事件、
 * 候选机制、经验证据、贝叶斯输入、反事实、稳健性结果、研究者备注和
 * 溯源检查放进同一个版本化文档。导出与导入都经过这一层，避免各面板
 * 各自导出一份互不引用的文件。
 */

import { 应用版本, 构建commit, 构建时间 } from '../version.js';
import { 构建导出记录 } from '../logic/exportRecord.js';
import { 提取事件候选机制, 模板版本, 匹配器版本 } from '../mechanisms/index.js';
import { 获取模型版本 } from '../logic/modelVersion.js';
import {
  研究包schema,
  研究包版本,
  反事实工件schema,
  不确定性工件schema,
  解释边界,
} from './constants.js';
import {
  构建溯源图,
  验证溯源引用,
  研究标识,
  场景指纹,
  稳定哈希,
  短哈希,
  文本,
} from './provenance.js';
import { 审计工作区边界 } from './boundary.js';
import { 验证研究包结构 } from '../validation/jsonSchema.js';

function 克隆(值) {
  if (值 === null || 值 === undefined) return null;
  try {
    return JSON.parse(JSON.stringify(值));
  } catch {
    return null;
  }
}

const 易变键 = new Set(['performance', 'wall_time_ms', 'heap_used_bytes', 'generated_at']);

/** 去掉运行时间/堆内存等环境相关字段，使相同研究内容得到相同 bundle_id。 */
function 去除易变字段(值) {
  if (值 === null || typeof 值 !== 'object') return 值;
  if (Array.isArray(值)) return 值.map(去除易变字段);
  const 结果 = {};
  for (const [k, v] of Object.entries(值)) {
    if (易变键.has(k)) continue;
    结果[k] = 去除易变字段(v);
  }
  return 结果;
}

function 工件哈希(工件) {
  // 与 JSON 导入后的表示对齐：undefined 字段会被 JSON.stringify 丢弃。
  let 规范 = 工件;
  try {
    规范 = JSON.parse(JSON.stringify(工件));
  } catch {
    规范 = 工件;
  }
  return 稳定哈希(去除易变字段(规范));
}

/** 把反事实面板状态规范为研究包工件；保留完整基线/分支记录以便审计与重算。 */
export function 规范化反事实工件(反事实) {
  if (!反事实 || typeof 反事实 !== 'object') return null;
  // 面板挂载时会发布一个只有默认表单、没有基线的空对象；它不是实验工件。
  if (!反事实.基准 && !反事实.比较 && !反事实.配对) return null;
  return {
    schema: 反事实工件schema,
    随机流: 文本(反事实.随机流, 'single_shared'),
    类型: 文本(反事实.类型),
    干预: 克隆(反事实.干预),
    理论说明: 文本(反事实.理论说明),
    基准: 克隆(反事实.基准),
    分支: 克隆(反事实.分支),
    比较: 克隆(反事实.比较),
    配对: 克隆(反事实.配对),
    错误: 文本(反事实.错误),
  };
}

/** 把不确定性面板状态规范为研究包工件。 */
export function 规范化不确定性工件(不确定性) {
  if (!不确定性 || typeof 不确定性 !== 'object') return null;
  return {
    schema: 不确定性工件schema,
    设计类型: 文本(不确定性.设计类型),
    次数: 不确定性.次数 ?? null,
    幅度: 不确定性.幅度 ?? null,
    设计: 克隆(不确定性.设计),
    结果: 克隆(不确定性.结果),
    分解: 克隆(不确定性.分解),
    结构: 克隆(不确定性.结构),
    稳定: 克隆(不确定性.稳定),
    局部: 克隆(不确定性.局部),
    morris: 克隆(不确定性.morris),
    sobol分析: 克隆(不确定性.sobol分析),
    mcmc运行: 克隆(不确定性.mcmc运行),
    校准结果: 克隆(不确定性.校准结果),
    校准目标: 克隆(不确定性.校准目标),
    错误: 文本(不确定性.错误),
  };
}

/** 明确写出模块之间的数据依赖，而不是只在界面上并列。 */
function 构建绑定({ 标识, 记录, 机制, 事件候选机制, 贝叶斯, 证据, 反事实, 不确定性 }) {
  const 事件 = Array.isArray(记录?.事件) ? 记录.事件 : [];
  const 基线 = 反事实?.基准 || null;
  const 比较 = 反事实?.比较 || null;
  return {
    scenario_to_run: 记录
      ? {
          scenario_id: 标识.scenario_id,
          run_id: 标识.run_id,
          scenario_fingerprint: 标识.scenario_fingerprint,
        }
      : null,
    run_to_events: 记录
      ? {
          run_id: 标识.run_id,
          event_count: 事件.length,
          event_ids: 事件.map((e) => 文本(e?.event_id)).filter(Boolean),
        }
      : null,
    run_to_mechanism_chain: 机制
      ? {
          run_id: 文本(机制.记录id) || 标识.run_id,
          step_count: (机制.环节 || []).length,
          step_ids: (机制.环节 || []).map((s) => 文本(s?.id)).filter(Boolean),
        }
      : null,
    run_to_event_candidates: 事件候选机制
      ? {
          run_id: 文本(事件候选机制.run_id) || 标识.run_id,
          candidate_ids: (事件候选机制.候选 || []).map((c) => 文本(c?.candidate_id)).filter(Boolean),
        }
      : null,
    evidence_to_bayesian: 贝叶斯
      ? {
          evidence_ids: (证据 || []).map((e) => 文本(e?.id)).filter(Boolean),
          hypothesis_ids: (贝叶斯.假说 || []).map((h) => 文本(h?.id)).filter(Boolean),
        }
      : null,
    baseline_to_comparison: 基线
      ? {
          baseline_run_id: 文本(基线.baseline_run_id) || null,
          comparison_status: 文本(比较?.status) || null,
        }
      : null,
    scenario_to_uncertainty: 不确定性
      ? {
          scenario_id: 标识.scenario_id,
          design_type: 文本(不确定性.设计类型) || null,
        }
      : null,
  };
}

/**
 * 构建 Research Bundle。
 * @param {Object} 输入 工作区状态与可选模块结果
 */
export function 构建研究包({
  场景 = null,
  记录 = null,
  机制 = null,
  机制审阅 = {},
  贝叶斯 = null,
  证据 = [],
  蒙特卡洛 = null,
  敏感性 = null,
  反事实 = null,
  不确定性 = null,
  诊断提示 = [],
  备注 = '',
  元数据 = {},
} = {}) {
  const 标识 = 研究标识({ 场景, 记录 });
  const 事件候选机制 = 记录 ? 提取事件候选机制(记录) : null;
  const 基础记录 = 构建导出记录({
    场景,
    记录,
    机制,
    贝叶斯,
    证据,
    蒙特卡洛,
    敏感性,
    诊断提示,
    机制审阅,
    元数据,
  });
  const 反事实工件 = 规范化反事实工件(反事实);
  const 不确定性工件 = 规范化不确定性工件(不确定性);
  const 溯源 = 构建溯源图({
    场景,
    记录,
    机制,
    机制审阅,
    事件候选机制,
    贝叶斯,
    证据,
    反事实: 反事实工件,
    不确定性,
  });
  const 引用检查 = 验证溯源引用({
    场景,
    记录,
    机制,
    事件候选机制,
    贝叶斯,
    证据,
    反事实: 反事实工件,
    不确定性,
  });
  const 边界 = 审计工作区边界({ 证据, 贝叶斯, 事件候选机制, 反事实: 反事实工件 });

  const 证据列表 = Array.isArray(基础记录.证据) ? 基础记录.证据 : [];
  const 受限证据 = 证据列表
    .filter((e) => e?.公开权限 === 'restricted_not_exported')
    .map((e) => 文本(e?.id));

  const artifacts = {
    run: 基础记录.推演,
    trace: 记录
      ? {
          schema: 'crisistrace-trace/v1',
          run_id: 记录.记录id || null,
          scenario_id: 记录.场景id || null,
          model_version: 文本(记录.追踪?.模型版本) || 获取模型版本(),
          seed: 记录.种子 ?? null,
          event_count: Array.isArray(记录.事件) ? 记录.事件.length : 0,
          parameters: 记录.参数 || null,
          information_structure: 记录.信息结构 || null,
          scheduler: 记录.调度 || null,
        }
      : null,
    mechanism: 基础记录.机制,
    mechanism_review: 克隆(机制审阅) || {},
    event_candidates: 基础记录.事件候选机制,
    evidence: 证据列表,
    bayesian: 基础记录.贝叶斯,
    counterfactual: 反事实工件,
    uncertainty: 不确定性工件,
    monte_carlo: 基础记录.蒙特卡洛,
    sensitivity: 基础记录.敏感性,
    diagnostics: 基础记录.诊断,
  };

  const hashes = Object.fromEntries(
    Object.entries(artifacts)
      .filter(([, v]) => v !== null)
      .map(([k, v]) => [k, 工件哈希(v)]),
  );

  const bundleId = `bundle-${短哈希({
    study_id: 标识.study_id,
    hashes,
  })}`;

  return {
    schema: 研究包schema,
    bundle_version: 研究包版本,
    bundle_id: bundleId,
    created_at: new Date().toISOString(),
    software: {
      product: 'CrisisTrace 危机推演台',
      version: 应用版本,
      commit: 构建commit,
      build_time: 构建时间,
      content_hash_algorithm: 'SHA-256',
    },
    environment: {
      runtime:
        typeof navigator !== 'undefined' && navigator.userAgent
          ? navigator.userAgent
          : 'Node.js test/CLI environment',
      note: 'Record the actual OS, browser/Node version, and dependency set with the archived bundle.',
    },
    model: {
      model_version: 文本(记录?.追踪?.模型版本) || 获取模型版本(),
      mechanism_template_version: 模板版本,
      mechanism_matcher_version: 匹配器版本,
    },
    study: {
      study_id: 标识.study_id,
      scenario_id: 标识.scenario_id,
      scenario_fingerprint: 标识.scenario_fingerprint,
      run_id: 标识.run_id,
      seed: 标识.seed,
      scenario: 克隆(场景),
      actors: 克隆(场景?.行为体 || 记录?.初始状态 || []),
      theory: 贝叶斯
        ? {
            observation: 文本(贝叶斯.观察),
            observation_source: 文本(贝叶斯.观察来源, 'researcher'),
            hypotheses: 克隆(贝叶斯.假说 || []),
            hypothesis_relations: 克隆(贝叶斯.假说关系 || null),
          }
        : null,
      run_config: 记录
        ? {
            seed: 记录.种子 ?? null,
            parameters: 克隆(记录.参数),
            random_stream: 克隆(记录.随机流),
            information_structure: 克隆(记录.信息结构),
            scheduler: 克隆(记录.调度),
          }
        : null,
    },
    artifacts,
    artifact_hashes: hashes,
    bindings: 构建绑定({
      标识,
      记录,
      机制,
      事件候选机制,
      贝叶斯,
      证据,
      反事实,
      不确定性,
    }),
    provenance: 溯源,
    validation: {
      references: 引用检查,
      boundary: 边界,
    },
    access: {
      policy:
        'Artifacts marked public may be shared. Evidence marked restricted_not_exported keeps a redacted excerpt only. The researcher must confirm redistribution rights before publishing.',
      restricted_evidence_ids: 受限证据,
      public_artifacts: Object.keys(artifacts).filter(
        (k) => !['evidence'].includes(k) && artifacts[k] !== null,
      ),
      restricted_artifacts: 受限证据.length ? ['evidence.原文摘录'] : [],
      redistribution_status_known: 证据列表.every(
        (e) => 文本(e?.公开权限, 'unknown') !== 'unknown',
      ),
    },
    researcher_notes: 文本(备注),
    boundaries: [...解释边界, ...(基础记录.方法边界 || [])],
    metadata: 克隆(元数据) || {},
  };
}

/**
 * 结构校验 Research Bundle。导入前必须通过；警告不阻断。
 */
export function 验证研究包(包) {
  const errors = [];
  const warnings = [];
  if (!包 || typeof 包 !== 'object' || Array.isArray(包)) {
    return { ok: false, errors: ['Research bundle is missing or not an object.'], warnings };
  }
  const 结构 = 验证研究包结构(包);
  if (!结构.ok) {
    for (const e of 结构.errors) errors.push(`Schema: ${e}`);
  }
  if (包.schema !== 研究包schema) {
    errors.push(`Unsupported bundle schema: ${包.schema || '(missing)'}; expected ${研究包schema}.`);
  }
  if (Number(包.bundle_version) !== 研究包版本) {
    warnings.push(`Bundle version ${包.bundle_version} differs from supported version ${研究包版本}.`);
  }
  for (const key of ['software', 'model', 'bindings', 'access', 'boundaries', 'validation']) {
    if (包[key] === undefined || 包[key] === null) {
      errors.push(`Bundle is missing required section "${key}".`);
    }
  }
  if (!包.software || typeof 包.software !== 'object' || !文本(包.software.product)) {
    errors.push('Bundle software metadata is incomplete.');
  }
  if (!包.model || typeof 包.model !== 'object' || !文本(包.model.model_version)) {
    errors.push('Bundle model metadata is incomplete.');
  }
  if (!包.study || typeof 包.study !== 'object') {
    errors.push('Bundle is missing study metadata.');
  } else {
    if (!文本(包.study.study_id)) errors.push('Bundle study_id is missing.');
    if (!包.study.scenario || typeof 包.study.scenario !== 'object') {
      errors.push('Bundle is missing the scenario snapshot.');
    } else {
      const 重新指纹 = 场景指纹(包.study.scenario);
      if (包.study.scenario_fingerprint && 重新指纹 !== 包.study.scenario_fingerprint) {
        errors.push('Bundle scenario fingerprint does not match the stored scenario snapshot.');
      }
      const 重新标识 = 研究标识({
        场景: 包.study.scenario,
        记录: 包.artifacts?.run || null,
        种子: 包.study.seed,
      });
      if (包.study.study_id !== 重新标识.study_id) {
        errors.push('Bundle study_id does not match its scenario, seed, and run.');
      }
      if (包.study.run_id && 包.artifacts?.run?.记录id
        && 包.study.run_id !== 包.artifacts.run.记录id) {
        errors.push('Bundle study.run_id does not match the stored run record.');
      }
      if (包.artifacts?.run?.场景快照) {
        const 运行指纹 = 场景指纹(包.artifacts.run.场景快照);
        const 研究指纹 = 场景指纹(包.study.scenario);
        if (运行指纹 !== 研究指纹) {
          errors.push('Stored run scenario snapshot does not match the bundle scenario.');
        }
      }
    }
  }
  if (!包.artifacts || typeof 包.artifacts !== 'object') {
    errors.push('Bundle is missing artifacts.');
  } else if (包.artifact_hashes && typeof 包.artifact_hashes === 'object') {
    for (const [key, expected] of Object.entries(包.artifact_hashes)) {
      if (包.artifacts[key] === undefined || 包.artifacts[key] === null) continue;
      const actual = 工件哈希(包.artifacts[key]);
      if (actual !== expected) {
        errors.push(`Artifact "${key}" does not match its recorded content hash.`);
      }
    }
  }
  if (!包.bindings || typeof 包.bindings !== 'object') {
    errors.push('Bundle bindings are missing.');
  }
  if (!包.access || typeof 包.access !== 'object' || !文本(包.access.policy)) {
    errors.push('Bundle access policy is missing.');
  }
  if (!Array.isArray(包.boundaries) || 包.boundaries.length === 0) {
    errors.push('Bundle boundary statements are missing.');
  }
  if (!包.validation || typeof 包.validation !== 'object') {
    errors.push('Bundle validation section is missing.');
  }
  if (!包.provenance || !Array.isArray(包.provenance.nodes)) {
    errors.push('Bundle is missing the provenance graph.');
  }
  if (包.model?.model_version && 包.model.model_version !== 获取模型版本()) {
    warnings.push(
      `Bundle model version ${包.model.model_version} differs from current ${获取模型版本()}; rerun before comparing trajectories.`,
    );
  }
  if (包.validation?.references && 包.validation.references.ok === false) {
    for (const e of 包.validation.references.errors || []) errors.push(`Reference check: ${e}`);
  }
  if (包.validation?.boundary && 包.validation.boundary.ok === false) {
    for (const e of 包.validation.boundary.errors || []) errors.push(`Epistemic boundary: ${e}`);
  }
  if (包.access && 包.access.redistribution_status_known === false) {
    warnings.push('Some evidence items have unknown redistribution status; confirm before sharing the bundle.');
  }

  // 重新计算引用与边界，而不是只相信包内自带的 validation 字段。
  if (包.study?.scenario && 包.artifacts) {
    const 状态 = 从研究包恢复状态(包);
    const 事件候选 = 包.artifacts.event_candidates || (状态.记录 ? 提取事件候选机制(状态.记录) : null);
    const 引用 = 验证溯源引用({
      场景: 状态.场景,
      记录: 状态.记录,
      机制: 状态.机制,
      事件候选机制: 事件候选,
      贝叶斯: 状态.贝叶斯,
      证据: 状态.证据,
      反事实: 状态.反事实,
      不确定性: 状态.不确定性,
    });
    if (!引用.ok) {
      for (const e of 引用.errors) errors.push(`Reference check: ${e}`);
    }
    const 边界 = 审计工作区边界({
      证据: 状态.证据,
      贝叶斯: 状态.贝叶斯,
      事件候选机制: 事件候选,
      反事实: 状态.反事实,
    });
    if (!边界.ok) {
      for (const e of 边界.errors) errors.push(`Epistemic boundary: ${e}`);
    }
    warnings.push(...引用.warnings, ...边界.warnings);
  }

  return { ok: errors.length === 0, errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}

/**
 * 从 Research Bundle 恢复工作区状态。调用前应先运行 验证研究包。
 */
export function 从研究包恢复状态(包) {
  const 场景 = 克隆(包?.study?.scenario);
  const 记录 = 克隆(包?.artifacts?.run) || null;
  const 机制 = 克隆(包?.artifacts?.mechanism) || null;
  const 贝叶斯 = 克隆(包?.artifacts?.bayesian);
  const 贝叶斯输入 = 贝叶斯
    ? {
        观察: 贝叶斯.观察 || '',
        观察来源: 贝叶斯.观察来源 || 'researcher',
        假说: 贝叶斯.假说 || [],
        假说关系: 贝叶斯.假说关系 || null,
      }
    : null;
  return {
    场景,
    记录,
    机制,
    机制审阅: 克隆(包?.artifacts?.mechanism_review) || {},
    贝叶斯: 贝叶斯输入,
    证据: 克隆(包?.artifacts?.evidence) || [],
    蒙特卡洛: 克隆(包?.artifacts?.monte_carlo) || null,
    敏感性: 克隆(包?.artifacts?.sensitivity) || null,
    反事实: 克隆(包?.artifacts?.counterfactual) || null,
    不确定性: 克隆(包?.artifacts?.uncertainty) || null,
    种子: 文本(包?.study?.seed ?? 记录?.种子 ?? ''),
    备注: 文本(包?.researcher_notes),
  };
}
