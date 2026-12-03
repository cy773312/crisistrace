import { describe, it, expect } from 'vitest';
import {
  获取检验类型,
  获取检验推断,
  生成VanEvera推断,
  检验类型标签,
} from '../src/logic/vanEvera.js';

describe('Van Evera 四类检验映射', () => {
  it('弱确定性 + 弱独特性 = Straw-in-the-Wind', () => {
    expect(获取检验类型('weak', 'weak')).toEqual({ 类型: 'straw', error: null });
  });

  it('强确定性 + 弱独特性 = Hoop Test', () => {
    expect(获取检验类型('strong', 'weak')).toEqual({ 类型: 'hoop', error: null });
  });

  it('弱确定性 + 强独特性 = Smoking Gun', () => {
    expect(获取检验类型('weak', 'strong')).toEqual({ 类型: 'smoking_gun', error: null });
  });

  it('强确定性 + 强独特性 = Doubly Decisive', () => {
    expect(获取检验类型('strong', 'strong')).toEqual({ 类型: 'doubly_decisive', error: null });
  });

  it('非法输入返回可读错误', () => {
    expect(获取检验类型('', 'weak').error).toBeTruthy();
    expect(获取检验类型('strong', 'maybe').error).toBeTruthy();
    expect(获取检验类型(null, null).error).toBeTruthy();
  });

  it('提供英文标签', () => {
    expect(检验类型标签.straw).toContain('Straw');
    expect(检验类型标签.hoop).toContain('Hoop');
    expect(检验类型标签.smoking_gun).toContain('Smoking Gun');
    expect(检验类型标签.doubly_decisive).toContain('Doubly Decisive');
  });
});

describe('Van Evera 检验推断', () => {
  it('Hoop 未通过 = 假说被排除', () => {
    const 推断 = 获取检验推断('hoop', 'fail');
    expect(推断.对假说.toLowerCase()).toContain('eliminat');
  });

  it('Smoking Gun 通过 = 有力支持，不写成软件确认', () => {
    const 推断 = 获取检验推断('smoking_gun', 'pass');
    expect(推断.对假说.toLowerCase()).toContain('support');
    expect(推断.对假说.toLowerCase()).not.toContain('prove');
    expect(推断.对假说.toLowerCase()).not.toContain('confirm');
  });

  it('Doubly Decisive 未通过 = 决定性排除', () => {
    const 推断 = 获取检验推断('doubly_decisive', 'fail');
    expect(推断.对假说.toLowerCase()).toContain('eliminat');
  });

  it('非法类型返回未知推断而不抛错', () => {
    const 推断 = 获取检验推断('unknown', 'pass');
    expect(推断.对假说).toBeTruthy();
    expect(推断.对竞争假说).toBeTruthy();
  });
});

describe('Van Evera 汇总', () => {
  it('汇总 Hoop 未通过并给出总体淘汰判断', () => {
    const 文本 = 生成VanEvera推断({
      hoop: { pass: 1, fail: 2 },
      smoking_gun: { pass: 0, fail: 0 },
      doubly_decisive: { pass: 0, fail: 0 },
      straw: { pass: 1, fail: 0 },
    });
    expect(文本).toContain('Hoop');
    expect(文本.toLowerCase()).toContain('eliminat');
  });

  it('汇总使用条件性措辞，不输出软件裁决', () => {
    const 文本 = 生成VanEvera推断({
      hoop: { pass: 0, fail: 1 },
      smoking_gun: { pass: 0, fail: 0 },
      doubly_decisive: { pass: 0, fail: 0 },
      straw: { pass: 0, fail: 0 },
    });
    expect(文本).toContain('if the coding is accepted');
    expect(文本.toLowerCase()).not.toContain('overall: the focal hypothesis is confirmed');
    expect(文本.toLowerCase()).not.toContain('overall: the focal hypothesis is eliminated');
  });

  it('没有任何有效检验时返回 null', () => {
    expect(
      生成VanEvera推断({
        hoop: { pass: 0, fail: 0 },
        smoking_gun: { pass: 0, fail: 0 },
        doubly_decisive: { pass: 0, fail: 0 },
        straw: { pass: 0, fail: 0 },
      }),
    ).toBeNull();
  });
});
