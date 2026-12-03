/**
 * 本地会话自动保存与恢复
 *
 * 仅使用浏览器 localStorage，不联网、不写入导出记录。
 * 任何存储异常（隐私模式、配额不足、损坏数据）都返回可读错误，
 * 调用方可以选择忽略，核心推演不依赖存储。
 */

import {
  文本,
  规范化场景,
  规范化机制,
  规范化机制审阅,
  规范化贝叶斯,
  规范化证据列表,
  验证记录,
  验证蒙特卡洛,
  验证敏感性,
} from './validation.js';

export const 会话存储键 = 'crisistrace-session-v1';
export const 会话版本 = 1;
export const 最大会话字符数 = 3_000_000;

const 允许标签 = new Set([
  'scenario',
  'actors',
  'simulation',
  'mechanism',
  'evidence',
  'bayes',
  'montecarlo',
  'counterfactual',
  'uncertainty',
  'export',
  'help',
]);

function 解析存储(存储) {
  if (存储) return 存储;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function 有效蒙特卡洛(mc) {
  return Boolean(mc) && 验证蒙特卡洛(mc).有效;
}

function 有效敏感性(s) {
  return Boolean(s) && 验证敏感性(s).有效;
}

/**
 * 保存当前工作区。
 * @returns {{ok:boolean, 原因?:string}}
 */
export function 保存会话(状态, 存储) {
  const s = 解析存储(存储);
  if (!s) return { ok: false, 原因: '当前浏览器不支持本地存储，自动保存已关闭' };

  try {
    const 数据 = {
      版本: 会话版本,
      保存时间: new Date().toISOString(),
      ...状态,
    };
    const 文本内容 = JSON.stringify(数据);
    if (文本内容.length > 最大会话字符数) {
      return { ok: false, 原因: '会话数据过大，未自动保存' };
    }
    s.setItem(会话存储键, 文本内容);
    return { ok: true };
  } catch {
    return { ok: false, 原因: '本地存储不可用或空间不足，自动保存失败' };
  }
}

/**
 * 读取上次会话。损坏或不兼容的数据会被安全地忽略。
 * @returns {{ok:boolean, data?:Object, 原因?:string}}
 */
export function 读取会话(存储) {
  const s = 解析存储(存储);
  if (!s) return { ok: false, 原因: '当前浏览器不支持本地存储' };

  try {
    const 原文 = s.getItem(会话存储键);
    if (!原文) return { ok: false, 原因: '没有上次会话' };
    const 数据 = JSON.parse(原文);
    if (!数据 || 数据.版本 !== 会话版本) {
      return { ok: false, 原因: '上次会话版本不兼容，已忽略' };
    }
    if (!数据.场景 || !Array.isArray(数据.场景.行为体)) {
      return { ok: false, 原因: '上次会话缺少有效的场景数据' };
    }

    const 场景 = 规范化场景(数据.场景);
    const 记录 = 数据.记录 && 验证记录(数据.记录).有效 ? 数据.记录 : null;

    return {
      ok: true,
      data: {
        场景,
        记录,
        机制: 规范化机制(数据.机制),
        机制审阅: 规范化机制审阅(数据.机制审阅),
        贝叶斯: 数据.贝叶斯 ? 规范化贝叶斯(数据.贝叶斯) : null,
        证据: 规范化证据列表(数据.证据),
        蒙特卡洛: 有效蒙特卡洛(数据.蒙特卡洛) ? 数据.蒙特卡洛 : null,
        敏感性: 有效敏感性(数据.敏感性) ? 数据.敏感性 : null,
        反事实: 数据.反事实 && typeof 数据.反事实 === 'object' ? 数据.反事实 : null,
        不确定性: 数据.不确定性 && typeof 数据.不确定性 === 'object' ? 数据.不确定性 : null,
        备注: 文本(数据.备注),
        种子: 文本(数据.种子, '20261030') || '20261030',
        tab: 允许标签.has(数据.tab) ? 数据.tab : 'scenario',
        保存时间: 文本(数据.保存时间),
      },
    };
  } catch {
    return { ok: false, 原因: '上次会话数据已损坏，已忽略' };
  }
}

export function 清除会话(存储) {
  const s = 解析存储(存储);
  if (!s) return { ok: false, 原因: '当前浏览器不支持本地存储' };
  try {
    s.removeItem(会话存储键);
    return { ok: true };
  } catch {
    return { ok: false, 原因: '清除本地会话失败' };
  }
}
