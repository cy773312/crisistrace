/**
 * 可选的 API 增强层（默认关闭）
 *
 * 边界：
 *  - 只有用户主动点击“生成”时才会发起网络请求；
 *  - API Key 由用户输入，仅保存在本机 localStorage，不随导出记录发送；
 *  - 生成结果只作为“行为体声明草稿”展示，不写入任何学术判断；
 *  - 未配置 API 时，核心推演、机制提取、贝叶斯比较和导出全部照常工作。
 */

export const 默认AI配置 = {
  启用: false,
  提供方: 'openai', // openai 兼容 / anthropic
  baseUrl: 'https://api.deepseek.com/v1',
  模型: 'deepseek-flash',
  apiKey: '',
  超时毫秒: 30000,
};

export const AI配置存储键 = 'crisistrace-ai-config-v1';

export function 读取AI配置() {
  try {
    if (typeof localStorage === 'undefined') return { ...默认AI配置 };
    const 原文 = localStorage.getItem(AI配置存储键);
    if (!原文) return { ...默认AI配置 };
    const 解析 = JSON.parse(原文);
    if (!解析 || typeof 解析 !== 'object') return { ...默认AI配置 };
    const 超时 = Number(解析.超时毫秒);
    return {
      ...默认AI配置,
      ...解析,
      启用: 解析.启用 === true,
      提供方: 解析.提供方 === 'anthropic' ? 'anthropic' : 'openai',
      baseUrl: typeof 解析.baseUrl === 'string' ? 解析.baseUrl : 默认AI配置.baseUrl,
      模型: typeof 解析.模型 === 'string' ? 解析.模型 : 默认AI配置.模型,
      apiKey: typeof 解析.apiKey === 'string' ? 解析.apiKey : '',
      超时毫秒: Number.isFinite(超时) && 超时 >= 1000 ? 超时 : 默认AI配置.超时毫秒,
    };
  } catch {
    return { ...默认AI配置 };
  }
}

export function 保存AI配置(配置) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(AI配置存储键, JSON.stringify(配置));
    return true;
  } catch {
    return false;
  }
}

export function AI配置可用(配置) {
  const 非空 = (值) => typeof 值 === 'string' && 值.trim().length > 0;
  return Boolean(
    配置 &&
      配置.启用 === true &&
      非空(配置.apiKey) &&
      非空(配置.baseUrl) &&
      非空(配置.模型),
  );
}

/** 生成行为体第一人称声明的提示词。仅包含推演上下文，不包含 API Key。 */
export function 构建声明提示({ 场景, 行为体, 行动, 理由, 紧张度, 回合 }) {
  const 利益 = (行为体?.利益 || []).map((x) => `${x.名称}(${x.权重})`).join('、');
  const system =
    '你是国际关系教学沙盘中的“行为体发言撰写助手”。' +
    '请只依据给定参数与行动，用第一人称写一段不超过 120 字的中文决策声明。' +
    '要求：说明为何选择该行动、最看重的利益与主要约束；不得虚构未给出的情报或机密；' +
    '不得声称这是真实决策者的原话；语气符合该行为体的处境。';
  const user = [
    `场景：${场景?.name || '—'}`,
    `研究问题：${场景?.question || '—'}`,
    `行为体：${行为体?.名称 || '—'}（角色：${行为体?.角色 || '—'}）`,
    `利益排序：${利益 || '—'}`,
    `能力 ${行为体?.能力}；决心 ${行为体?.决心}；风险容忍 ${行为体?.风险容忍}；对对手信任 ${行为体?.初始信任}`,
    `第 ${回合} 回合当前紧张度：${紧张度}`,
    `选择行动：${行动?.label || '—'}（攻击性 ${行动?.aggression}）`,
    `系统给出的效用解释：${理由 || '—'}`,
  ].join('\n');
  return { system, user };
}

function 规范化地址(baseUrl) {
  return String(baseUrl || '').trim().replace(/\/+$/, '');
}

/**
 * 调用用户自行配置的模型 API。
 * @param {Object} 配置
 * @param {{system:string,user:string}} 提示
 * @param {Function} fetchImpl 便于测试注入
 * @returns {Promise<{ok:boolean, text?:string, error?:string}>}
 */
export async function 生成行为体声明(配置, 提示, fetchImpl) {
  const fetchFn = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  if (!fetchFn) return { ok: false, error: '当前环境不支持网络请求' };
  if (!AI配置可用(配置)) {
    return { ok: false, error: '未配置 API。该功能为可选增强，不影响核心推演。' };
  }

  const base = 规范化地址(配置.baseUrl);
  const 提供方 = 配置.提供方 === 'anthropic' ? 'anthropic' : 'openai';

  let url;
  let headers;
  let body;

  if (提供方 === 'anthropic') {
    url = `${base}/messages`;
    headers = {
      'content-type': 'application/json',
      'x-api-key': 配置.apiKey,
      'anthropic-version': '2023-06-01',
    };
    body = {
      model: 配置.模型,
      max_tokens: 400,
      system: 提示.system,
      messages: [{ role: 'user', content: 提示.user }],
    };
  } else {
    url = `${base}/chat/completions`;
    headers = {
      'content-type': 'application/json',
      Authorization: `Bearer ${配置.apiKey}`,
    };
    body = {
      model: 配置.模型,
      temperature: 0.7,
      max_tokens: 400,
      messages: [
        { role: 'system', content: 提示.system },
        { role: 'user', content: 提示.user },
      ],
    };
  }

  const 超时毫秒 = Math.max(1000, Number(配置.超时毫秒) || 30000);
  const 控制器 =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const 计时器 = 控制器 ? setTimeout(() => 控制器.abort(), 超时毫秒) : null;

  try {
    const 响应 = await fetchFn(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      ...(控制器 ? { signal: 控制器.signal } : {}),
    });
    if (!响应.ok) {
      const 文本 = await 响应.text().catch(() => '');
      return { ok: false, error: `API 返回 ${响应.status}${文本 ? `：${文本.slice(0, 200)}` : ''}` };
    }
    const 数据 = await 响应.json();
    const text =
      提供方 === 'anthropic'
        ? 数据?.content?.[0]?.text
        : 数据?.choices?.[0]?.message?.content;
    if (!text) return { ok: false, error: 'API 响应中未找到文本内容' };
    return { ok: true, text: String(text).trim() };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, error: `请求超时（${Math.round(超时毫秒 / 1000)} 秒），请检查网络或接口配置` };
    }
    return { ok: false, error: `请求失败：${err?.message || err}` };
  } finally {
    if (计时器) clearTimeout(计时器);
  }
}
