import { describe, it, expect, vi } from 'vitest';
import {
  默认AI配置,
  AI配置可用,
  构建声明提示,
  生成行为体声明,
} from '../src/logic/llmClient.js';

const 可用配置 = {
  ...默认AI配置,
  启用: true,
  apiKey: 'test-key',
  baseUrl: 'https://example.com/v1',
  模型: 'test-model',
};

const 提示 = { system: '系统提示', user: '用户上下文' };

describe('可选 API 配置', () => {
  it('未启用或缺少 Key 时判定不可用', () => {
    expect(AI配置可用({ ...可用配置, 启用: false })).toBe(false);
    expect(AI配置可用({ ...可用配置, 启用: 'true' })).toBe(false);
    expect(AI配置可用({ ...可用配置, apiKey: '' })).toBe(false);
    expect(AI配置可用({ ...可用配置, apiKey: '   ' })).toBe(false);
    expect(AI配置可用(可用配置)).toBe(true);
  });

  it('未配置时不发起请求并返回可读错误', async () => {
    const fetchMock = vi.fn();
    const r = await 生成行为体声明({ ...可用配置, apiKey: '' }, 提示, fetchMock);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('未配置');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('OpenAI 兼容调用', () => {
  it('构造正确的 URL、鉴权头与请求体', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: ' 这是声明 ' } }] }),
    }));
    const r = await 生成行为体声明(可用配置, 提示, fetchMock);
    expect(r).toEqual({ ok: true, text: '这是声明' });

    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('https://example.com/v1/chat/completions');
    expect(opts.headers.Authorization).toBe('Bearer test-key');
    const body = JSON.parse(opts.body);
    expect(body.model).toBe('test-model');
    expect(body.messages[0]).toEqual({ role: 'system', content: '系统提示' });
    expect(body.messages[1]).toEqual({ role: 'user', content: '用户上下文' });
  });
});

describe('Anthropic 调用', () => {
  it('使用 messages 端点与 x-api-key 头', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ content: [{ text: '声明内容' }] }),
    }));
    const 配置 = { ...可用配置, 提供方: 'anthropic', baseUrl: 'https://api.anthropic.com/v1/' };
    const r = await 生成行为体声明(配置, 提示, fetchMock);
    expect(r).toEqual({ ok: true, text: '声明内容' });

    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(opts.headers['x-api-key']).toBe('test-key');
    expect(opts.headers['anthropic-version']).toBe('2023-06-01');
  });
});

describe('错误处理', () => {
  it('HTTP 错误返回状态码', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => 'unauthorized',
    }));
    const r = await 生成行为体声明(可用配置, 提示, fetchMock);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('401');
  });

  it('网络异常被捕获', async () => {
    const fetchMock = vi.fn(async () => { throw new Error('network down'); });
    const r = await 生成行为体声明(可用配置, 提示, fetchMock);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('network down');
  });

  it('请求携带中止信号以支持超时', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
    }));
    await 生成行为体声明(可用配置, 提示, fetchMock);
    const [, opts] = fetchMock.mock.calls[0];
    expect(opts.signal).toBeDefined();
  });

  it('中止错误转换为可读的超时提示', async () => {
    const fetchMock = vi.fn(async () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    });
    const r = await 生成行为体声明(可用配置, 提示, fetchMock);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('超时');
  });
});
