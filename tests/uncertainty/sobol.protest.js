import { describe, it, expect } from 'vitest';
import { 运行Sobol分析, 索博尔分析schema } from '../../src/sensitivity/sobol.js';
import { 创建随机数 } from '../../src/logic/rng.js';

const 圆周率 = Math.PI;

// Ishigami: Y = sin(x1) + a sin^2(x2) + b x3^4 sin(x1), x ~ U(-π, π).
// a=7, b=0.1 时解析指数:
//   一阶 [0.3139, 0.4424, 0]
//   总效应 [0.5576, 0.4424, 0.2437]
const Ishigami = (参数) => {
  const [x1, x2, x3] = 参数.map((p) => p.value);
  return Math.sin(x1) + 7 * Math.sin(x2) ** 2 + 0.1 * x3 ** 4 * Math.sin(x1);
};

function 均匀(name, lower, upper) {
  return { scope: 'scenario', name, distribution: 'uniform', lower, upper };
}

function 均匀设计(parameters) {
  return { independence_assumption: 'assumed_independent', parameters };
}

const Ishigami设计 = 均匀设计([
  均匀('x1', -圆周率, 圆周率),
  均匀('x2', -圆周率, 圆周率),
  均匀('x3', -圆周率, 圆周率),
]);

// 可加线性函数: Var(x1)=1/12, Var(2x2)=4/12，份额为 1/5 与 4/5。
const 线性 = (参数) => 参数[0].value + 2 * 参数[1].value;
const 线性设计 = 均匀设计([均匀('x1', 0, 1), 均匀('x2', 0, 1)]);

function 指数表(rows) {
  return Object.fromEntries(rows.map((行) => [行.name, 行.estimate]));
}

describe('Sobol 方差分解', () => {
  it('Ishigami 函数：一阶与总效应接近解析值', () => {
    const r = 运行Sobol分析(Ishigami, Ishigami设计, { 基础样本数N: 4096, 种子: 20261030 });
    expect(r.ok).toBe(true);
    expect(r.schema).toBe(索博尔分析schema);
    expect(r.schema).toBe('crisistrace-sobol/v1');
    expect(r.status).toBe('COMPLETED');
    expect(r.k).toBe(3);
    expect(r.replications).toBe(1);
    expect(r.cost).toBe(4096 * (2 * 3 + 2));

    const 一阶 = 指数表(r.first_order);
    const 总效应 = 指数表(r.total_effect);
    expect(Math.abs(一阶.x1 - 0.3139)).toBeLessThan(0.05);
    expect(Math.abs(一阶.x2 - 0.4424)).toBeLessThan(0.05);
    expect(Math.abs(一阶.x3 - 0)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x1 - 0.5576)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x2 - 0.4424)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x3 - 0.2437)).toBeLessThan(0.05);
  });

  it('线性可加函数：一阶与总效应份额为 1/5 和 4/5', () => {
    const r = 运行Sobol分析(线性, 线性设计, {
      基础样本数N: 16384,
      种子: 20261030,
      bootstrap: 100,
    });
    expect(r.ok).toBe(true);
    const 一阶 = 指数表(r.first_order);
    const 总效应 = 指数表(r.total_effect);
    expect(Math.abs(一阶.x1 - 0.2)).toBeLessThan(0.05);
    expect(Math.abs(一阶.x2 - 0.8)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x1 - 0.2)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x2 - 0.8)).toBeLessThan(0.05);
  });

  it('相同种子产生完全相同的指数与自举区间', () => {
    const 选项 = { 基础样本数N: 1024, 种子: 20261030, bootstrap: 50 };
    const a = 运行Sobol分析(Ishigami, Ishigami设计, 选项);
    const b = 运行Sobol分析(Ishigami, Ishigami设计, 选项);
    expect(a.first_order.map((x) => x.estimate)).toEqual(b.first_order.map((x) => x.estimate));
    expect(a.total_effect.map((x) => x.estimate)).toEqual(b.total_effect.map((x) => x.estimate));
    expect(a.first_order.map((x) => x.ci95)).toEqual(b.first_order.map((x) => x.ci95));
  });

  it('随机模型：重复种子平均后接近解析份额，成本计入重复', () => {
    // 合成噪声仅用于检验重复平均；不是经验数据，也不是外部验证。
    const 随机线性 = (参数, 种子) => {
      const x1 = 参数[0].value;
      const x2 = 参数[1].value;
      const 噪声 = (创建随机数(种子)() - 0.5) * 0.15 * (0.5 + x1);
      return x1 + 2 * x2 + 噪声;
    };
    const 单次 = 运行Sobol分析(随机线性, 线性设计, {
      基础样本数N: 4096,
      种子: 20261030,
      重复种子数: 1,
      bootstrap: 100,
    });
    const 四次 = 运行Sobol分析(随机线性, 线性设计, {
      基础样本数N: 4096,
      种子: 20261030,
      重复种子数: 4,
      bootstrap: 100,
    });
    expect(四次.ok).toBe(true);
    expect(四次.replications).toBe(4);
    expect(四次.cost).toBe(4096 * (2 * 2 + 2) * 4);
    expect(单次.cost).toBe(4096 * (2 * 2 + 2));

    const 一阶 = 指数表(四次.first_order);
    const 总效应 = 指数表(四次.total_effect);
    expect(Math.abs(一阶.x1 - 0.2)).toBeLessThan(0.05);
    expect(Math.abs(一阶.x2 - 0.8)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x1 - 0.2)).toBeLessThan(0.05);
    expect(Math.abs(总效应.x2 - 0.8)).toBeLessThan(0.05);
    expect(四次.warnings.join(' ')).toContain('重复种子数');
  });

  it('bootstrap 区间包含点估计且可复现', () => {
    const 选项 = { 基础样本数N: 4096, 种子: 20261030, bootstrap: 200 };
    const a = 运行Sobol分析(线性, 线性设计, 选项);
    const b = 运行Sobol分析(线性, 线性设计, 选项);
    expect(a.bootstrap.method).toBe('percentile_bootstrap');
    expect(a.bootstrap.iterations).toBe(200);
    expect(a.bootstrap.valid_iterations).toBeGreaterThan(0);
    for (const 行 of [...a.first_order, ...a.total_effect]) {
      expect(行.ci95).not.toBeNull();
      expect(行.ci95.下限).toBeLessThanOrEqual(行.estimate);
      expect(行.ci95.上限).toBeGreaterThanOrEqual(行.estimate);
    }
    expect(a.first_order.map((x) => x.ci95)).toEqual(b.first_order.map((x) => x.ci95));
    expect(a.total_effect.map((x) => x.ci95)).toEqual(b.total_effect.map((x) => x.ci95));
  });

  it('收敛诊断报告 N/4、N/2、3N/4、N 的前缀估计', () => {
    const 单参数设计 = 均匀设计([均匀('x1', 0, 1)]);
    const r = 运行Sobol分析((参数) => 参数[0].value, 单参数设计, {
      基础样本数N: 2048,
      种子: 20261030,
      bootstrap: 50,
    });
    expect(r.convergence.points.map((点) => 点.sample_size)).toEqual([512, 1024, 1536, 2048]);
    expect(r.convergence.converged).toBe(true);
    expect(r.convergence.note).toContain('启发式');
    for (const 点 of r.convergence.points) {
      expect(点.first_order).toHaveLength(1);
      expect(点.total_effect).toHaveLength(1);
    }
  });

  it('固定参数作为常量传入评估函数', () => {
    const 设计 = {
      independence_assumption: 'assumed_independent',
      parameters: [
        均匀('x1', 0, 1),
        { scope: 'scenario', name: '偏移', distribution: 'fixed', fixed_value: 0.5 },
      ],
    };
    const r = 运行Sobol分析((参数) => {
      const x1 = 参数.find((p) => p.name === 'x1').value;
      const 偏移 = 参数.find((p) => p.name === '偏移').value;
      if (偏移 !== 0.5) throw new Error('固定参数未被传入');
      return x1 + 偏移;
    }, 设计, { 基础样本数N: 1024, 种子: 20261030, bootstrap: 50 });
    expect(r.ok).toBe(true);
    expect(r.k).toBe(1);
    expect(r.first_order[0].estimate).toBeTypeOf('number');
  });

  it('truncated_normal 通过逆 CDF 采样；bootstrap=0 时不返回区间', () => {
    const 设计 = 均匀设计([{
      scope: 'scenario',
      name: 'x1',
      distribution: 'truncated_normal',
      lower: 0,
      upper: 1,
      mean: 0.5,
      sd: 0.2,
    }]);
    const r = 运行Sobol分析((参数) => 参数[0].value, 设计, {
      基础样本数N: 512,
      种子: 20261030,
      bootstrap: 0,
    });
    expect(r.ok).toBe(true);
    expect(r.first_order[0].estimate).toBeTypeOf('number');
    expect(r.first_order[0].ci95).toBeNull();
  });
});

describe('Sobol 输入校验', () => {
  const 选项 = { 基础样本数N: 64, 种子: 20261030, bootstrap: 0 };

  it('联合分布设计被拒绝', () => {
    const 设计 = {
      independence_assumption: 'assumed_independent',
      parameters: [均匀('x1', 0, 1)],
      joint_distribution: {
        type: 'discrete',
        scenarios: [{
          weight: 1,
          values: [{ scope: 'scenario', name: 'x1', value: 0.5 }],
        }],
      },
    };
    const r = 运行Sobol分析((参数) => 参数[0].value, 设计, 选项);
    expect(r.ok).toBe(false);
    expect(r.status).toBe('NOT_RUN');
    expect(r.errors.join(' ')).toContain('joint_distribution');
    expect(r.boundary.length).toBeGreaterThan(0);
  });

  it('未显式声明独立时被拒绝', () => {
    const 设计 = { parameters: [均匀('x1', 0, 1), 均匀('x2', 0, 1)] };
    const r = 运行Sobol分析(线性, 设计, 选项);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('assumed_independent');
  });

  it('Beta 没有 ppf 时被拒绝', () => {
    const 设计 = 均匀设计([{
      scope: 'scenario',
      name: 'x1',
      distribution: 'beta',
      alpha: 2,
      beta: 5,
      lower: 0,
      upper: 1,
    }]);
    const r = 运行Sobol分析((参数) => 参数[0].value, 设计, 选项);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('ppf');
  });

  it('无限边界被拒绝', () => {
    const 设计 = 均匀设计([{
      scope: 'scenario',
      name: 'x1',
      distribution: 'truncated_normal',
      lower: -Infinity,
      upper: Infinity,
      mean: 0,
      sd: 1,
    }]);
    const r = 运行Sobol分析((参数) => 参数[0].value, 设计, 选项);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('有限');
  });

  it('评估函数返回非有限值时失败', () => {
    const r = 运行Sobol分析(() => NaN, 线性设计, 选项);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('非有限');
  });

  it('零方差模型给出明确失败', () => {
    const r = 运行Sobol分析(() => 3, 线性设计, 选项);
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('方差');
  });
});
