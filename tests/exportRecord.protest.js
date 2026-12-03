import { describe, it, expect } from 'vitest';
import { 按id获取场景, 克隆场景 } from '../src/logic/scenarios.js';
import { 运行推演 } from '../src/logic/simulation.js';
import { 提取候选机制 } from '../src/logic/mechanism.js';
import {
  构建导出记录,
  导出JSON,
  导出Markdown,
  导出CSV,
  触发下载,
  方法边界声明,
} from '../src/logic/exportRecord.js';

function 构建() {
  const 场景 = 按id获取场景('cuban-1962');
  const 记录 = 运行推演(场景, { 种子: 22 });
  const 机制 = 提取候选机制(记录, 场景);
  const 贝叶斯 = {
    观察: '危机在高压下转向磋商',
    假说: [
      { id: 'h1', 名称: '威慑奏效', 先验: 0.4, pEgivenH: 0.7 },
      { id: 'h2', 名称: '相互克制', 先验: 0.35, pEgivenH: 0.4 },
      { id: 'h3', 名称: '误判升级', 先验: 0.25, pEgivenH: 0.2 },
    ],
  };
  return 构建导出记录({ 场景, 记录, 机制, 贝叶斯 });
}

describe('导出记录', () => {
  it('保留假说关系与证据来源字段', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 贝叶斯 = {
      观察: '危机在高压下转向磋商',
      假说: [
        { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.7 },
        { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.3 },
      ],
      假说关系: {
        relation: 'mutually_exclusive',
        exhaustive: false,
        assumption_acknowledged: true,
      },
    };
    const 证据 = [{
      id: 'e1',
      标题: 'Memorandum',
      作者或机构: 'National Archives',
      原文摘录: 'The president directed further discussion.',
      研究者解释: 'The researcher reads this as restraint.',
      公开权限: 'public',
      epistemic_source: 'EMPIRICAL_EVIDENCE',
    }];
    const 数据 = 构建导出记录({ 场景, 记录, 机制, 贝叶斯, 证据 });
    expect(数据.贝叶斯.假说关系.relation).toBe('mutually_exclusive');
    expect(数据.贝叶斯.假说关系.assumption_acknowledged).toBe(true);
    expect(数据.证据[0].作者或机构).toBe('National Archives');
    expect(数据.证据[0].epistemic_source).toBe('EMPIRICAL_EVIDENCE');
  });

  it('显式非完备假说集合不导出归一化后验，并附带严格审计', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 贝叶斯 = {
      观察: '危机降级',
      假说: [
        { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.8 },
        { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.2 },
      ],
      假说关系: {
        relation: 'mutually_exclusive',
        exhaustive: false,
        assumption_acknowledged: false,
      },
    };
    const 数据 = 构建导出记录({ 场景, 记录, 机制, 贝叶斯 });
    expect(数据.贝叶斯.严格审计.模式).toBe('blocked');
    expect(数据.贝叶斯.对照.行.every((h) => h.后验 === null)).toBe(true);
  });

  it('受限来源的原文摘录不进入导出', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 贝叶斯 = {
      观察: '危机降级',
      假说: [
        { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.8 },
        { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.2 },
      ],
    };
    const 数据 = 构建导出记录({
      场景,
      记录,
      机制,
      贝叶斯,
      证据: [{
        id: 'e1',
        标题: 'Restricted source',
        原文摘录: 'TOP SECRET',
        公开权限: 'restricted_not_exported',
      }],
    });
    const 文本 = 导出JSON(数据);
    expect(文本).not.toContain('TOP SECRET');
    expect(文本).toContain('[redacted: restricted source]');
  });

  it('证据层被阻断时 Markdown 不崩溃并标注阻断', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 贝叶斯 = {
      观察: '危机降级',
      假说: [
        { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.8 },
        { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.2 },
      ],
    };
    const 数据 = 构建导出记录({
      场景,
      记录,
      机制,
      贝叶斯,
      证据: [{
        id: 'e1',
        关联假说id: 'h1',
        pEgivenH: 0.9,
        pEgivenNotH: 0.1,
        epistemic_source: 'SIMULATED_EVENT',
      }],
    });
    expect(() => 导出Markdown(数据)).not.toThrow();
    expect(导出Markdown(数据)).toContain('blocked by evidence audit');
  });

  it('JSON 可被重新解析并保留 schema', () => {
    const 数据 = 构建();
    const 文本 = 导出JSON(数据);
    const 解析 = JSON.parse(文本);
    expect(解析.schema).toBe('crisistrace-record/v1');
    expect(解析.推演.种子).toBe(22);
    expect(解析.机制.环节.length).toBeGreaterThan(0);
  });

  it('Markdown 包含关键章节与方法边界', () => {
    const md = 导出Markdown(构建());
    expect(md).toContain('## 一、研究设计');
    expect(md).toContain('## 四、推演轨迹');
    expect(md).toContain('## 六、候选机制链');
    expect(md).toContain('## 七、贝叶斯比较');
    expect(md).toContain('## 十、方法边界声明');
    expect(md).toContain(方法边界声明[0]);
  });

  it('Markdown 包含随机种子以支持复现', () => {
    const md = 导出Markdown(构建());
    expect(md).toContain('随机种子');
    expect(md).toContain('22');
  });

  it('Markdown 包含转折回合互动矩阵', () => {
    const md = 导出Markdown(构建());
    expect(md).toContain('互动矩阵（转折回合）');
    expect(md).toContain('对象对来源威胁信念');
    expect(md).toContain('不参与计算');
  });

  it('Markdown 与 JSON 包含事件追踪摘要', () => {
    const 数据 = 构建();
    const md = 导出Markdown(数据);
    expect(md).toContain('事件追踪摘要');
    expect(md).toContain('Observation');
    expect(md).toContain('不是现实因果');
    const 解析 = JSON.parse(导出JSON(数据));
    expect(解析.推演.事件.length).toBeGreaterThan(0);
    expect(解析.推演.追踪.模型版本).toContain('crisistrace');
  });

  it('CSV 行数等于回合数×行为体数 + 表头', () => {
    const 数据 = 构建();
    const csv = 导出CSV(数据.推演);
    const 行 = csv.split('\n');
    const 预期 = 数据.推演.回合.length * 数据.场景.行为体.length + 1;
    expect(行).toHaveLength(预期);
    expect(行[0]).toContain('回合,时间,紧张度');
  });

  it('JSON 保留场景的 shortName 与自定义字段', () => {
    const 场景 = 克隆场景(按id获取场景('cuban-1962'));
    场景.shortName = '自定义简称';
    场景.备注 = '自定义备注';
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 数据 = 构建导出记录({ 场景, 记录 });
    const 解析 = JSON.parse(导出JSON(数据));
    expect(解析.场景.shortName).toBe('自定义简称');
    expect(解析.场景.备注).toBe('自定义备注');
  });

  it('CSV 正确引用逗号、引号，并防止公式注入', () => {
    const 数据 = 构建();
    数据.推演.回合[0].动作[0].名称 = '美国, 西方';
    数据.推演.回合[0].动作[1].名称 = '=HYPERLINK("x")';
    const csv = 导出CSV(数据.推演);
    expect(csv).toContain('"美国, 西方"');
    expect(csv).toContain('"\'=HYPERLINK(""x"")"');
  });

  it('Markdown 包含初始合作度与蒙特卡洛种子', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 蒙特卡洛 = { 次数: 20, 抖动: 0.1, 种子: 22, 升级概率: 0.1, 未降级概率: 0.2, 平均最终紧张度: 30, 平均峰值紧张度: 70, 平均回合数: 9, 结局分布: [{ 标签: '危机降级', 次数: 20, 占比: 1 }] };
    const md = 导出Markdown(构建导出记录({ 场景, 记录, 蒙特卡洛 }));
    expect(md).toContain('初始合作度');
    expect(md).toContain('随机种子：22');
    expect(md).toContain('未降级频率');
  });

  it('反事实记录在 Markdown 与 CSV 中标注研究者干预', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, {
      种子: 22,
      干预: { 回合: 5, 行为体id: 'ussr', 行动: 'full' },
    });
    const md = 导出Markdown(构建导出记录({ 场景, 记录 }));
    expect(md).toContain('反事实干预');
    expect(md).toContain('研究者强制');
    const csv = 导出CSV(记录);
    expect(csv.split('\n')[0]).toContain('干预');
    expect(csv).toContain('研究者强制');
  });

  it('证据权重与多假说对账进入导出', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 贝叶斯 = {
      观察: '危机降级',
      假说: [
        { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.7 },
        { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.3 },
      ],
    };
    const 证据 = [
      {
        id: 'e1',
        标题: 'Weighted evidence',
        关联假说id: 'h1',
        关联环节id: 机制.环节[0].id,
        pEgivenH: 0.8,
        pEgivenNotH: 0.4,
        依赖权重: 0.5,
        epistemic_source: 'EMPIRICAL_EVIDENCE',
      },
    ];
    const 数据 = 构建导出记录({ 场景, 记录, 机制, 贝叶斯, 证据 });
    const 解析 = JSON.parse(导出JSON(数据));
    expect(解析.贝叶斯.对账.行[0].证据层后验).toBeCloseTo(0.5857864376, 9);
    expect(解析.贝叶斯.对账.行[0].状态).toBe('different');
    const md = 导出Markdown(数据);
    expect(md).toContain('多假说—证据层对账');
    expect(md).toContain('加权 LR');
  });

  it('Node 环境不执行浏览器下载', () => {
    expect(触发下载('x.json', '{}')).toBe(false);
  });

  it('证据层进入 JSON 与 Markdown，并给出顺序后验', () => {
    const 场景 = 按id获取场景('cuban-1962');
    const 记录 = 运行推演(场景, { 种子: 22 });
    const 机制 = 提取候选机制(记录, 场景);
    const 贝叶斯 = {
      观察: '危机降级',
      假说: [
        { id: 'h1', 名称: '威慑奏效', 先验: 0.5, pEgivenH: 0.7 },
        { id: 'h2', 名称: '相互克制', 先验: 0.5, pEgivenH: 0.3 },
      ],
    };
    const 证据 = [
      {
        id: 'e1',
        标题: 'EXCOMM transcript',
        引用: 'FRUS 1962, doc. 1',
        日期: '1962-10-16',
        关联假说id: 'h1',
        关联环节id: 机制.环节[0].id,
        可观察含义: 'The United States considered a blockade rather than an air strike.',
        确定性: 'strong',
        独特性: 'weak',
        检验类型: 'hoop',
        检验结果: 'pass',
        pEgivenH: 0.8,
        pEgivenNotH: 0.4,
      },
    ];
    const 数据 = 构建导出记录({ 场景, 记录, 机制, 贝叶斯, 证据 });
    const 解析 = JSON.parse(导出JSON(数据));
    expect(解析.证据).toHaveLength(1);
    expect(解析.证据[0].标题).toBe('EXCOMM transcript');
    const md = 导出Markdown(数据);
    expect(md).toContain('证据与贝叶斯过程追踪');
    expect(md).toContain('Hoop Test');
    expect(md).toContain('顺序贝叶斯更新');
    expect(md).toContain('最终后验');
  });
});
