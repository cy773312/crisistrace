/**
 * 导入此前导出的 CrisisTrace JSON 研究记录。
 *
 * 导入是只读解析：不执行文件中的任何代码，只接受
 * `crisistrace-record/v1` 结构，并对场景与推演记录做结构校验。
 */

import {
  文本,
  规范化场景,
  规范化机制,
  规范化机制审阅,
  规范化贝叶斯,
  规范化证据列表,
  验证场景,
  验证记录,
  验证蒙特卡洛,
  验证敏感性,
} from './validation.js';
import {
  研究包schema,
  验证研究包,
  从研究包恢复状态,
} from '../integration/index.js';

export const 导入schema = 'crisistrace-record/v1';
// A full Research Bundle with counterfactual and Monte Carlo artifacts can
// exceed 4 MB. Keep the limit high enough that an exported bundle is
// importable, while still bounding pathological files.
export const 最大导入字符数 = 20_000_000;

function 解析研究包(数据) {
  const 验证 = 验证研究包(数据);
  if (!验证.ok) {
    return { ok: false, error: `研究包校验失败：${验证.errors[0]}` };
  }
  const 原始 = 从研究包恢复状态(数据);
  const 场景 = 规范化场景(原始.场景);
  const 场景校验 = 验证场景(场景);
  if (!场景校验.有效) {
    return { ok: false, error: `研究包场景数据不完整：${场景校验.错误[0]}` };
  }
  if (原始.记录) {
    const 记录校验 = 验证记录(原始.记录);
    if (!记录校验.有效) {
      return { ok: false, error: `研究包推演记录不完整：${记录校验.错误[0]}` };
    }
  }
  return {
    ok: true,
    格式: 研究包schema,
    研究包: 数据,
    警告: 验证.warnings,
    状态: {
      场景,
      记录: 原始.记录,
      机制: 规范化机制(原始.机制),
      机制审阅: 规范化机制审阅(原始.机制审阅),
      贝叶斯: 原始.贝叶斯 ? 规范化贝叶斯(原始.贝叶斯) : null,
      证据: 规范化证据列表(原始.证据),
      蒙特卡洛: 原始.蒙特卡洛 || null,
      敏感性: 原始.敏感性 || null,
      反事实: 原始.反事实 || null,
      不确定性: 原始.不确定性 || null,
      备注: 文本(原始.备注),
      种子: 文本(原始.种子 ?? 原始.记录?.种子 ?? 数据.study?.seed),
    },
  };
}

export function 解析导入记录(原文) {
  if (typeof 原文 !== 'string' || !原文.trim()) {
    return { ok: false, error: '文件为空或不是文本文件' };
  }
  if (原文.length > 最大导入字符数) {
    return { ok: false, error: '文件过大，无法安全导入' };
  }

  let 数据;
  try {
    数据 = JSON.parse(原文);
  } catch {
    return { ok: false, error: '不是有效的 JSON 文件' };
  }

  if (!数据 || (数据.schema !== 导入schema && 数据.schema !== 研究包schema)) {
    return { ok: false, error: `不支持的记录格式，需要 ${导入schema} 或 ${研究包schema}` };
  }

  if (数据.schema === 研究包schema) {
    return 解析研究包(数据);
  }

  const 场景 = 规范化场景(数据.场景);
  const 场景校验 = 验证场景(场景);
  if (!场景校验.有效) {
    return { ok: false, error: `场景数据不完整：${场景校验.错误[0]}` };
  }

  const 记录校验 = 验证记录(数据.推演);
  if (!记录校验.有效) {
    return { ok: false, error: `推演记录不完整：${记录校验.错误[0]}` };
  }

  const 对应场景id = 文本(数据.推演.场景id);
  if (对应场景id && 对应场景id !== 场景.id) {
    return { ok: false, error: '推演记录与场景不匹配，无法安全导入' };
  }
  const 快照场景id = 文本(数据.推演.场景快照?.id);
  if (快照场景id && 快照场景id !== 场景.id) {
    return { ok: false, error: '推演记录的场景快照与当前场景不匹配' };
  }

  let 蒙特卡洛 = null;
  if (数据.蒙特卡洛 !== undefined && 数据.蒙特卡洛 !== null) {
    const 校验 = 验证蒙特卡洛(数据.蒙特卡洛);
    if (!校验.有效) return { ok: false, error: `稳健性结果无效：${校验.错误[0]}` };
    蒙特卡洛 = 数据.蒙特卡洛;
  }

  let 敏感性 = null;
  if (数据.敏感性 !== undefined && 数据.敏感性 !== null) {
    const 校验 = 验证敏感性(数据.敏感性);
    if (!校验.有效) return { ok: false, error: `敏感性结果无效：${校验.错误[0]}` };
    敏感性 = 数据.敏感性;
  }

  return {
    ok: true,
    状态: {
      场景,
      记录: 数据.推演,
      机制: 规范化机制(数据.机制),
      机制审阅: 规范化机制审阅(数据.机制审阅),
      贝叶斯: 数据.贝叶斯 ? 规范化贝叶斯(数据.贝叶斯) : null,
      证据: 规范化证据列表(数据.证据),
      蒙特卡洛,
      敏感性,
      种子: 文本(数据.推演.种子),
    },
  };
}
