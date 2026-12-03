/**
 * 稳定序列化与内容指纹（纯函数）
 *
 * 对象键按字典序递归排序，数组保持原顺序。用于比较基线与分支的
 * 干预前状态，避免因对象构造顺序不同而误判“轨迹不一致”。
 */

import { sha256 } from '../logic/hash.js';

export function 稳定序列化(值) {
  if (值 === null || typeof 值 !== 'object') return JSON.stringify(值 ?? null);
  if (Array.isArray(值)) return `[${值.map((项) => 稳定序列化(项)).join(',')}]`;
  const 键 = Object.keys(值).sort();
  return `{${键.map((k) => `${JSON.stringify(k)}:${稳定序列化(值[k])}`).join(',')}}`;
}

export function 稳定哈希(值) {
  return sha256(稳定序列化(值));
}

export function 短哈希(值, 长度 = 12) {
  return 稳定哈希(值).slice(0, Math.max(4, Math.min(64, 长度)));
}
