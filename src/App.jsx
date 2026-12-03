import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { 场景库, 克隆场景, 按id获取场景 } from './logic/scenarios.js';
import { 运行推演, 运行蒙特卡洛, 敏感性分析 } from './logic/simulation.js';
import { 提取候选机制, 运行诊断, 诊断摘要 } from './logic/mechanism.js';
import { 结局英, 行动英 } from './i18n/en.js';
import {
  提取事件候选机制,
  应用机制审阅,
  更新审阅,
} from './mechanisms/index.js';
import { 运行证据诊断 } from './logic/evidence.js';
import { 获取模型版本 } from './logic/modelVersion.js';
import { 规范化场景, 验证场景 } from './logic/validation.js';
import { 保存会话, 读取会话, 清除会话 } from './logic/sessionStore.js';
import { 解析导入记录 } from './logic/importRecord.js';
import {
  默认AI配置,
  读取AI配置,
  保存AI配置,
  AI配置可用,
} from './logic/llmClient.js';

import WelcomeScreen from './components/WelcomeScreen.jsx';
import ScenarioPanel from './components/ScenarioPanel.jsx';
import ActorPanel from './components/ActorPanel.jsx';
import SimulationPanel from './components/SimulationPanel.jsx';
import MechanismPanel from './components/MechanismPanel.jsx';
import EvidencePanel from './components/EvidencePanel.jsx';
import BayesPanel from './components/BayesPanel.jsx';
import MonteCarloPanel from './components/MonteCarloPanel.jsx';
import CounterfactualPanel from './components/CounterfactualPanel.jsx';
import UncertaintyPanel from './components/UncertaintyPanel.jsx';
import ExportPanel from './components/ExportPanel.jsx';
import HelpPanel from './components/HelpPanel.jsx';
import DemoBar from './components/DemoBar.jsx';
import ResearchGuide from './components/ResearchGuide.jsx';

const 导航项 = [
  { key: 'scenario', no: '01', label: 'Scenario', hint: 'Question and initial conditions' },
  { key: 'actors', no: '02', label: 'Actors', hint: 'Modeling assumptions' },
  { key: 'simulation', no: '03', label: 'Simulation', hint: 'Turn-by-turn decisions' },
  { key: 'mechanism', no: '04', label: 'Mechanism', hint: 'Candidates and diagnostics' },
  { key: 'evidence', no: '05', label: 'Evidence', hint: 'Van Evera and Bayes' },
  { key: 'bayes', no: '06', label: 'Bayesian', hint: 'Rival explanations' },
  { key: 'montecarlo', no: '07', label: 'Robustness', hint: 'Outcome distribution' },
  { key: 'counterfactual', no: '08', label: 'Counterfactual', hint: 'Baseline, intervention, paired simulation' },
  { key: 'uncertainty', no: '09', label: 'Uncertainty', hint: 'Sampling design, MCSE, sensitivity' },
  { key: 'export', no: '10', label: 'Export', hint: 'Reproducible record' },
  { key: 'help', no: '?', label: 'Help', hint: 'Methods and limits' },
];

const 演示步骤 = [
  { tab: 'scenario', title: '① Choose a crisis scenario', detail: 'Cuban missile crisis (1962): multi-actor decision-making under nuclear risk.' },
  { tab: 'actors', title: '② Inspect the modeling assumptions', detail: 'Capability, resolve, risk tolerance, trust, and position shape the action space.' },
  { tab: 'simulation', title: '③ Run an interpretable simulation', detail: 'Open any turn to inspect probabilities and utility decomposition; click ↻ for a counterfactual replay.' },
  { tab: 'mechanism', title: '④ Extract candidate mechanism steps', detail: 'Steps start as candidates and require researcher confirmation.' },
  { tab: 'evidence', title: '⑤ Code evidence and Bayesian process tracing', detail: 'P(E|H), P(E|¬H), and Van Evera test types are all researcher inputs.' },
  { tab: 'bayes', title: '⑥ Compare rival explanations', detail: 'Priors and P(E|H) are entered manually by the researcher.' },
  { tab: 'montecarlo', title: '⑦ Test robustness', detail: 'Outcome distribution and one-factor sensitivity under parameter perturbation.' },
  { tab: 'export', title: '⑧ Export a reproducible record', detail: 'JSON / Markdown / CSV with seeds and the full decision log.' },
];

function 默认贝叶斯() {
  return {
    观察: 'The crisis shifted toward negotiation and mutual concessions under high pressure, and tension declined in the later rounds.',
    观察来源: 'researcher',
    假说: [
      { id: 'h1', 名称: 'Deterrence and coercive diplomacy worked', 先验: 0.4, pEgivenH: 0.7 },
      { id: 'h2', 名称: 'Mutual restraint and common interests', 先验: 0.35, pEgivenH: 0.45 },
      { id: 'h3', 名称: 'Misperception and escalation spiral', 先验: 0.25, pEgivenH: 0.2 },
    ],
    假说关系: {
      relation: 'mutually_exclusive',
      exhaustive: null,
      assumption_acknowledged: false,
      conditional_on: [],
      notes: 'Demo presets: the researcher must confirm whether this set is mutually exclusive and exhaustive.',
    },
  };
}

function 格式化时间(iso) {
  if (!iso) return 'Unknown time';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown time';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function 读取恢复候选() {
  const r = 读取会话();
  if (!r.ok) return null;
  const d = r.data;
  return {
    数据: d,
    场景名称: d.场景?.name || d.场景?.shortName || 'Untitled scenario',
    结局: d.记录?.结局?.标签 || 'Not run',
    保存时间: 格式化时间(d.保存时间),
  };
}

function 品牌标识() {
  return (
    <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
      <circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.7" />
      <circle cx="24" cy="24" r="4.5" fill="currentColor" />
      <path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
    </svg>
  );
}

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [tab, setTab] = useState('scenario');
  const [场景, set场景] = useState(() => 规范化场景(克隆场景(场景库[0])));
  const [记录, set记录] = useState(null);
  const [反事实基线, set反事实基线] = useState(null);
  const [机制, set机制] = useState(null);
  const [机制审阅, set机制审阅] = useState({});
  const [蒙特卡洛, set蒙特卡洛] = useState(null);
  const [敏感性, set敏感性] = useState(null);
  const [反事实结果, set反事实结果] = useState(null);
  const [不确定性结果, set不确定性结果] = useState(null);
  const [研究备注, set研究备注] = useState('');
  const [贝叶斯, set贝叶斯] = useState(默认贝叶斯);
  const [证据, set证据] = useState([]);
  const [种子, set种子] = useState('20261030');
  const [aiConfig, setAiConfig] = useState(读取AI配置);
  const [演示, set演示] = useState({ active: false, step: 0 });
  const [提示, set提示] = useState(null);
  const [恢复候选, set恢复候选] = useState(读取恢复候选);
  const [自动保存, set自动保存] = useState(false);
  const [导读打开, set导读打开] = useState(false);
  const 提示计时 = useRef(null);
  const 保存错误已提示 = useRef(false);
  const 导航条 = useRef(null);
  const 最新状态 = useRef(null);

  const 显示提示 = useCallback((文本) => {
    set提示(文本);
    if (提示计时.current) clearTimeout(提示计时.current);
    提示计时.current = setTimeout(() => set提示(null), 2600);
  }, []);

  const 标记修改 = useCallback(() => set自动保存(true), []);
  const 关闭导读 = useCallback(() => set导读打开(false), []);
  const 接收反事实结果 = useCallback((结果) => set反事实结果(结果), []);
  const 接收不确定性结果 = useCallback((结果) => set不确定性结果(结果), []);
  const 更新研究备注 = useCallback((值) => {
    set研究备注(值);
    set自动保存(true);
  }, []);

  const 事件机制结果 = useMemo(
    () => (记录 ? 提取事件候选机制(记录) : null),
    [记录],
  );
  const 事件候选 = useMemo(
    () => (事件机制结果 ? 应用机制审阅(事件机制结果.候选, 机制审阅) : []),
    [事件机制结果, 机制审阅],
  );

  const 机制诊断结果 = useMemo(
    () => 运行诊断({ 场景, 记录, 机制, 贝叶斯 }),
    [场景, 记录, 机制, 贝叶斯],
  );
  const 证据诊断结果 = useMemo(
    () => 运行证据诊断({ 假说: 贝叶斯?.假说, 证据, 机制 }),
    [贝叶斯, 证据, 机制],
  );
  const 诊断结果 = useMemo(
    () => [...机制诊断结果, ...证据诊断结果],
    [机制诊断结果, 证据诊断结果],
  );
  const 诊断统计 = useMemo(() => 诊断摘要(诊断结果), [诊断结果]);

  // 切换工作流页面时回到顶部，避免长页面停留在上一次的滚动位置。
  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  // 演示进行中手动切换页面时，让底部导览跟随当前页面，避免步骤与内容错位。
  useEffect(() => {
    if (!演示.active) return;
    const 对应步骤 = 演示步骤.findIndex((s) => s.tab === tab);
    if (对应步骤 >= 0 && 对应步骤 !== 演示.step) {
      set演示({ active: true, step: 对应步骤 });
    }
  }, [tab, 演示.active, 演示.step]);

  // 移动端横向导航：让当前步骤自动滚入视野。
  useEffect(() => {
    const 活动项 = 导航条.current?.querySelector('.nav-item.active');
    活动项?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [tab]);

  // 只在用户真正修改过工作区后才自动保存，避免打开欢迎页就覆盖上次会话。
  useEffect(() => {
    if (!自动保存) return undefined;
    const 计时器 = setTimeout(() => {
      const 结果 = 保存会话({
        场景,
        记录,
        机制,
        机制审阅,
        贝叶斯,
        证据,
        蒙特卡洛,
        敏感性,
        反事实: 反事实结果,
        不确定性: 不确定性结果,
        备注: 研究备注,
        种子,
        tab,
      });
      if (结果.ok) {
        保存错误已提示.current = false;
      } else if (!保存错误已提示.current) {
        保存错误已提示.current = true;
        显示提示(结果.原因 || 'Autosave failed');
      }
    }, 600);
    return () => clearTimeout(计时器);
  }, [自动保存, 场景, 记录, 机制, 机制审阅, 贝叶斯, 证据, 蒙特卡洛, 敏感性, 反事实结果, 不确定性结果, 研究备注, 种子, tab, 显示提示]);

  // 记录最新工作区，供页面隐藏时同步落盘。
  useEffect(() => {
    最新状态.current = {
      场景, 记录, 机制, 机制审阅, 贝叶斯, 证据, 蒙特卡洛, 敏感性,
      反事实: 反事实结果, 不确定性: 不确定性结果, 备注: 研究备注, 种子, tab,
    };
  });

  // 关闭、刷新或切到后台时立即保存，避免 600ms 防抖窗口内丢失刚做的修改。
  useEffect(() => {
    if (!自动保存) return undefined;
    const 立即保存 = () => {
      const 状态 = 最新状态.current;
      if (状态) 保存会话(状态);
    };
    const 隐藏时 = () => {
      if (document.visibilityState === 'hidden') 立即保存();
    };
    window.addEventListener('pagehide', 立即保存);
    document.addEventListener('visibilitychange', 隐藏时);
    return () => {
      window.removeEventListener('pagehide', 立即保存);
      document.removeEventListener('visibilitychange', 隐藏时);
    };
  }, [自动保存]);

  const 重置结果 = () => {
    set记录(null);
    set反事实基线(null);
    set机制(null);
    set蒙特卡洛(null);
    set敏感性(null);
    set反事实结果(null);
    set不确定性结果(null);
  };

  const 加载场景 = (下一个场景) => {
    const 副本 = 规范化场景(克隆场景(下一个场景));
    set场景(副本);
    重置结果();
    set贝叶斯(默认贝叶斯());
    set证据([]);
    set种子('20261030');
    setTab('scenario');
    set演示({ active: false, step: 0 });
    标记修改();
    显示提示(`Loaded: ${副本.name || 副本.shortName}`);
  };

  const 更新场景 = (下一个场景) => {
    set场景(规范化场景(下一个场景));
    重置结果();
    set演示({ active: false, step: 0 });
    标记修改();
  };

  // 研究问题与背景文字不改动推演；初始条件会进入机制叙事，变更后需重新运行。
  const 更新研究设计 = (下一个场景) => {
    const 规范化 = 规范化场景(下一个场景);
    const 条件变化 =
      JSON.stringify(规范化.initialConditions) !== JSON.stringify(场景.initialConditions) ||
      JSON.stringify(规范化.行动集 || null) !== JSON.stringify(场景.行动集 || null);
    set场景(规范化);
    if (条件变化) {
      重置结果();
      显示提示('Scenario conditions changed; rerun the simulation');
    }
    set演示({ active: false, step: 0 });
    标记修改();
  };

  const 更新种子 = (值) => {
    set种子(值);
    标记修改();
  };

  const 运行 = (种子参数) => {
    const 校验 = 验证场景(场景);
    if (!校验.有效) {
      setTab('scenario');
      显示提示(校验.错误[0] || 'Scenario configuration is incomplete; cannot run');
      return false;
    }
    const 原始种子 = 种子参数 ?? 种子;
    const 种子文本 = String(原始种子 ?? '').trim();
    const 数值 = Number(种子文本);
    const s = 种子文本 !== '' && Number.isFinite(数值) ? Math.trunc(数值) : 20261030;
    try {
      const 新记录 = 运行推演(场景, { 种子: s });
      set记录(新记录);
      set反事实基线(null);
      set机制(提取候选机制(新记录, 场景));
      set机制审阅({});
      set蒙特卡洛(null);
      set敏感性(null);
      set反事实结果(null);
      set不确定性结果(null);
      set种子(String(新记录.种子));
      setTab('simulation');
      标记修改();
      显示提示(`Simulation complete: ${结局英(新记录.结局.标签)} (seed ${s})`);
      return true;
    } catch (错误) {
      显示提示(`Simulation failed: ${错误?.message || 错误}`);
      return false;
    }
  };

  /** 研究者锁定某一回合的某个行动，按同一种子重跑；基线保留用于对照。 */
  const 运行反事实 = ({ 回合, 行为体id, 行动 } = {}) => {
    if (!记录) {
      显示提示('Run a baseline simulation first');
      return false;
    }
    const 校验 = 验证场景(场景);
    if (!校验.有效) {
      setTab('scenario');
      显示提示(校验.错误[0] || 'Scenario configuration is incomplete; cannot run the counterfactual');
      return false;
    }
    const 种子文本 = String(记录.种子 ?? 种子 ?? '').trim();
    const 种子数 = Number(种子文本);
    const s = 种子文本 !== '' && Number.isFinite(种子数) ? Math.trunc(种子数) : 20261030;
    try {
      const 新记录 = 运行推演(场景, {
        种子: s,
        干预: { 回合, 行为体id, 行动 },
      });
      if (!新记录.干预) {
        显示提示('That action is not enabled in this scenario; no counterfactual trajectory was generated');
        return false;
      }
      set反事实基线(反事实基线 || 记录);
      set记录(新记录);
      set机制(提取候选机制(新记录, 场景));
      set机制审阅({});
      set蒙特卡洛(null);
      set敏感性(null);
      set反事实结果(null);
      set不确定性结果(null);
      set种子(String(新记录.种子));
      setTab('simulation');
      标记修改();
      显示提示(
        `Counterfactual generated: round ${新记录.干预.回合}, forced “${行动英(新记录.干预.行动)}”`,
      );
      return true;
    } catch (错误) {
      显示提示(`Counterfactual simulation failed: ${错误?.message || 错误}`);
      return false;
    }
  };

  const 恢复基线 = () => {
    if (!反事实基线) return;
    set记录(反事实基线);
    set机制(提取候选机制(反事实基线, 场景));
    set机制审阅({});
    set蒙特卡洛(null);
    set敏感性(null);
    set反事实结果(null);
    set不确定性结果(null);
    set种子(String(反事实基线.种子));
    set反事实基线(null);
    标记修改();
    显示提示('Baseline trajectory restored');
  };

  const 提取机制 = () => {
    if (!记录) {
      显示提示('Run a simulation first');
      return false;
    }
    try {
      set机制(提取候选机制(记录, 场景));
      标记修改();
      显示提示('Candidate mechanism chain re-extracted from the simulation log');
      return true;
    } catch (错误) {
      显示提示(`Mechanism extraction failed: ${错误?.message || 错误}`);
      return false;
    }
  };

  const 更新机制 = (下一个) => {
    set机制(下一个);
    标记修改();
  };

  const 更新候选审阅 = (candidateId, status, patch) => {
    const 结果 = 更新审阅(机制审阅, candidateId, status, patch);
    if (!结果.ok) {
      显示提示(结果.原因 || 'Failed to update review status');
      return false;
    }
    set机制审阅(结果.审阅);
    标记修改();
    return true;
  };

  const 更新贝叶斯 = (下一个) => {
    set贝叶斯(下一个);
    标记修改();
  };

  const 更新证据 = (下一个) => {
    set证据(Array.isArray(下一个) ? 下一个 : []);
    标记修改();
  };

  const 校验并运行统计 = (执行) => {
    const 校验 = 验证场景(场景);
    if (!校验.有效) {
      setTab('scenario');
      显示提示(校验.错误[0] || 'Scenario configuration is incomplete; cannot compute');
      return;
    }
    执行();
  };

  const 运行稳健性 = (选项) => {
    校验并运行统计(() => {
      try {
        const 种子文本 = String(选项?.种子 ?? 种子 ?? '').trim();
        const 种子数 = Number(种子文本);
        const mc = 运行蒙特卡洛(场景, {
          ...选项,
          种子: 种子文本 !== '' && Number.isFinite(种子数) ? 种子数 : 20261030,
        });
        set蒙特卡洛(mc);
        set敏感性(null);
        标记修改();
        显示提示(`Monte Carlo complete: ${mc.次数} runs`);
      } catch (错误) {
        显示提示(`Monte Carlo failed: ${错误?.message || 错误}`);
      }
    });
  };

  const 运行敏感性 = (选项) => {
    校验并运行统计(() => {
      try {
        const 种子文本 = String(选项?.种子 ?? 种子 ?? '').trim();
        const 种子数 = Number(种子文本);
        const r = 敏感性分析(场景, {
          ...选项,
          种子: 种子文本 !== '' && Number.isFinite(种子数) ? 种子数 : 20261030,
        });
        set敏感性(r);
        标记修改();
        显示提示('One-factor sensitivity analysis complete');
      } catch (错误) {
        显示提示(`Sensitivity analysis failed: ${错误?.message || 错误}`);
      }
    });
  };

  const 保存配置 = (配置) => {
    setAiConfig(配置);
    const 写入成功 = 保存AI配置(配置);
    if (!写入成功) {
      显示提示('Save failed: local storage unavailable');
      return;
    }
    显示提示(配置.启用 && 配置.apiKey ? 'API configuration saved (local only)' : 'Configuration saved; no API call is made unless enabled');
  };

  const 清除配置 = () => {
    const 清空 = { ...默认AI配置 };
    setAiConfig(清空);
    const 写入成功 = 保存AI配置(清空);
    显示提示(写入成功 ? 'API configuration cleared' : 'Configuration cleared in memory, but local storage write failed');
  };

  const 准备演示数据 = () => {
    const s = 规范化场景(克隆场景(按id获取场景('cuban-1962')));
    const rec = 运行推演(s, { 种子: 22 });
    const mc = 运行蒙特卡洛(s, { 次数: 200, 种子: 22 });
    return { s, rec, mc };
  };

  const 保存当前工作 = () =>
    保存会话({
      场景, 记录, 机制, 机制审阅, 贝叶斯, 证据, 蒙特卡洛, 敏感性,
      反事实: 反事实结果, 不确定性: 不确定性结果, 备注: 研究备注, 种子, tab,
    });

  const 应用演示数据 = (数据, 目标标签, 步骤) => {
    // 已有工作区时，演示不自动覆盖本地会话；全新打开时才允许演示自动保存。
    const 已有工作 = 自动保存 || Boolean(恢复候选);
    // 立即落盘，避免用户刚运行就点演示时，600ms 防抖尚未写入而丢失上次工作。
    // 仅在有未落盘修改时写入；仅在欢迎页看到“继续会话”但尚未进入时，不要覆盖原会话。
    if (自动保存) 保存当前工作();
    set场景(数据.s);
    set种子('22');
    set记录(数据.rec);
    set反事实基线(null);
    set机制(提取候选机制(数据.rec, 数据.s));
    set机制审阅({});
    set贝叶斯(默认贝叶斯());
    set证据([]);
    set蒙特卡洛(数据.mc);
    set敏感性(null);
    set反事实结果(null);
    set不确定性结果(null);
    set研究备注('');
    setScreen('app');
    setTab(目标标签);
    set演示({ active: true, step: 步骤 });
    set自动保存(!已有工作);
  };

  const 开始演示 = () => {
    try {
      应用演示数据(准备演示数据(), 'scenario', 0);
      显示提示('Demo ready: follow the bottom tour step by step');
    } catch (错误) {
      显示提示(`Demo initialization failed: ${错误?.message || 错误}`);
    }
  };

  const 快速体验 = (目标) => {
    const 步骤表 = {
      simulation: 2,
      mechanism: 3,
      evidence: 4,
      bayes: 5,
      montecarlo: 6,
      export: 7,
    };
    try {
      应用演示数据(准备演示数据(), 目标, 步骤表[目标] ?? 2);
      显示提示('Example data ready: you can start exploring');
    } catch (错误) {
      显示提示(`Example data preparation failed: ${错误?.message || 错误}`);
    }
  };

  const 演示下一步 = () => {
    const 下一步 = 演示.step + 1;
    if (下一步 >= 演示步骤.length) {
      set演示({ active: false, step: 0 });
      setTab('export');
      显示提示('Demo complete: export the reproducible record here');
      return;
    }
    set演示({ active: true, step: 下一步 });
    setTab(演示步骤[下一步].tab);
  };

  const 演示上一步 = () => {
    if (演示.step <= 0) return;
    const 上一步 = 演示.step - 1;
    set演示({ active: true, step: 上一步 });
    setTab(演示步骤[上一步].tab);
  };

  const 继续会话 = () => {
    const 数据 = 恢复候选?.数据;
    if (!数据) {
      显示提示('No recoverable session');
      return;
    }
    try {
      set场景(规范化场景(数据.场景));
      set记录(数据.记录 || null);
      set反事实基线(null);
      set机制(数据.机制 || null);
      set机制审阅(数据.机制审阅 || {});
      set贝叶斯(
        数据.贝叶斯 && 数据.贝叶斯.假说?.length ? 数据.贝叶斯 : 默认贝叶斯(),
      );
      set证据(Array.isArray(数据.证据) ? 数据.证据 : []);
      set蒙特卡洛(数据.蒙特卡洛 || null);
      set敏感性(数据.敏感性 || null);
      set反事实结果(数据.反事实 || null);
      set不确定性结果(数据.不确定性 || null);
      set研究备注(数据.备注 || '');
      set种子(数据.种子 || '20261030');
      setTab(数据.tab || 'scenario');
      setScreen('app');
      set自动保存(true);
      set演示({ active: false, step: 0 });
      显示提示('Last session restored');
    } catch (错误) {
      显示提示(`Restore failed: ${错误?.message || 错误}`);
    }
  };

  const 返回欢迎 = () => {
    if (自动保存) {
      set恢复候选({
        数据: {
          场景, 记录, 机制, 机制审阅, 贝叶斯, 证据, 蒙特卡洛, 敏感性,
          反事实: 反事实结果, 不确定性: 不确定性结果, 备注: 研究备注, 种子, tab,
        },
        场景名称: 场景.name || 场景.shortName || 'Untitled scenario',
        结局: 记录?.结局?.标签 || 'Not run',
        保存时间: 格式化时间(new Date().toISOString()),
      });
    } else if (!恢复候选) {
      // 演示期间不写自动保存；返回首页时从本机读取此前的工作区，避免“会话好像丢了”。
      const 读取 = 读取恢复候选();
      if (读取) set恢复候选(读取);
    }
    setScreen('welcome');
  };

  const 开始新会话 = () => {
    set自动保存(false);
    const 清除结果 = 清除会话();
    set场景(规范化场景(克隆场景(场景库[0])));
    set记录(null);
    set反事实基线(null);
    set机制(null);
    set机制审阅({});
    set蒙特卡洛(null);
    set敏感性(null);
    set反事实结果(null);
    set不确定性结果(null);
    set研究备注('');
    set贝叶斯(默认贝叶斯());
    set证据([]);
    set种子('20261030');
    setTab('scenario');
    set演示({ active: false, step: 0 });
    setScreen('welcome');
    set恢复候选(null);
    显示提示(
      清除结果.ok ? 'Local session cleared' : 'Workspace reset, but local storage clear failed',
    );
  };

  const 导入记录 = (原文) => {
    const 结果 = 解析导入记录(原文);
    if (!结果.ok) return 结果;
    try {
      const s = 结果.状态;
      set场景(s.场景);
      set记录(s.记录);
      set反事实基线(null);
      set机制(s.机制 || null);
      set机制审阅(s.机制审阅 || {});
      set贝叶斯(
        s.贝叶斯 && s.贝叶斯.假说?.length ? s.贝叶斯 : 默认贝叶斯(),
      );
      set证据(Array.isArray(s.证据) ? s.证据 : []);
      set蒙特卡洛(s.蒙特卡洛 || null);
      set敏感性(s.敏感性 || null);
      set反事实结果(s.反事实 || null);
      set不确定性结果(s.不确定性 || null);
      set研究备注(s.备注 || '');
      set种子(s.种子 || '20261030');
      setTab(s.记录 ? 'simulation' : 'scenario');
      setScreen('app');
      set自动保存(true);
      set演示({ active: false, step: 0 });
      return { ok: true };
    } catch (错误) {
      return { ok: false, error: `Failed to apply record: ${错误?.message || 错误}` };
    }
  };

  const 取得下一步 = () => {
    switch (tab) {
      case 'scenario':
        return { label: 'Next: configure actors', action: () => setTab('actors') };
      case 'actors':
        return {
          label: 记录 ? 'Next: view simulation' : 'Next: go to simulation',
          action: () => setTab('simulation'),
        };
      case 'simulation':
        return {
          label: 记录 ? 'Next: view mechanism' : 'Run a simulation first',
          enabled: Boolean(记录),
          action: () => {
            if (记录 && !机制) 提取机制();
            setTab('mechanism');
          },
        };
      case 'mechanism':
        return {
          label: 机制 ? 'Next: code evidence' : 'Extract candidate mechanism chain',
          enabled: Boolean(记录),
          action: () => {
            if (!机制) {
              提取机制();
              return;
            }
            setTab('evidence');
          },
        };
      case 'evidence':
        return { label: 'Next: compare explanations', action: () => setTab('bayes') };
      case 'bayes':
        return { label: 'Next: robustness check', action: () => setTab('montecarlo') };
      case 'montecarlo':
        return { label: 'Next: counterfactual experiment', action: () => setTab('counterfactual') };
      case 'counterfactual':
        return { label: 'Next: uncertainty analysis', action: () => setTab('uncertainty') };
      case 'uncertainty':
        return { label: 'Next: export record', action: () => setTab('export') };
      default:
        return null;
    }
  };

  if (screen === 'welcome') {
    return (
      <>
        <WelcomeScreen
          on演示={开始演示}
          on进入={() => {
            setScreen('app');
            setTab('scenario');
          }}
          on说明={() => {
            setScreen('app');
            setTab('help');
          }}
          on打开导读={() => set导读打开(true)}
          on快速体验={快速体验}
          上次会话={恢复候选}
          on继续={继续会话}
        />
        <ResearchGuide
          open={导读打开}
          onClose={关闭导读}
          on演示={开始演示}
          on快速体验={快速体验}
        />
        {提示 && (
          <div className="toast" role="status" aria-live="polite">
            {提示}
          </div>
        )}
      </>
    );
  }

  const 高危诊断 = 诊断结果.filter((d) => d.严重程度 === '高').length;
  const 下一步 = 取得下一步();
  const 当前导航 = 导航项.find((n) => n.key === tab) || 导航项[0];
  const 当前模型版本 = 获取模型版本();
  const 模型版本短 = 当前模型版本.replace('crisistrace-model/', '');

  return (
    <div className={`app ${演示.active ? 'demo-active' : ''}`} data-model-version={当前模型版本}>
      <header className="topbar">
        <button
          type="button"
          className="brand brand-button"
          onClick={返回欢迎}
          aria-label="Back to welcome screen"
          title="Back to welcome screen (the workspace is saved automatically)"
        >
          <span className="brand-icon">
            <品牌标识 />
          </span>
          <span className="brand-name">CrisisTrace</span>
          <span className="brand-sub">Crisis Analysis Workbench</span>
        </button>

        <div className="topbar-badges">
          <span className="badge badge-ok">
            <span className="pulse-dot" /> Local · no API
          </span>
          <span
            className="badge badge-dim"
            title={`Active simulation model: ${当前模型版本}. The browser UI runs v2; the library default remains v1 for frozen tests and archived results.`}
          >
            Model {模型版本短}
          </span>
          <button
            type="button"
            className={`badge badge-api badge-button ${AI配置可用(aiConfig) ? 'badge-accent' : 'badge-dim'}`}
            title="Core workflow does not require an API. Click to configure the optional text layer."
            onClick={() => {
              setTab('help');
              window.setTimeout(() => {
                document.getElementById('api-settings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            }}
          >
            Optional API {AI配置可用(aiConfig) ? 'configured' : 'not configured'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => set导读打开(true)}>
            Demo guide
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={开始演示}>
            Run demo
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="nav-label">Workflow</div>
          <nav className="nav" ref={导航条}>
            {导航项.map((item) => (
              <button
                type="button"
                key={item.key}
                className={`nav-item ${tab === item.key ? 'active' : ''}`}
                onClick={() => setTab(item.key)}
                aria-current={tab === item.key ? 'page' : undefined}
              >
                <span className="nav-no">{item.no}</span>
                <span className="nav-text">
                  <span className="nav-title">{item.label}</span>
                  <span className="nav-hint">{item.hint}</span>
                </span>
                {item.key === 'mechanism' && 高危诊断 > 0 && (
                  <span className="nav-alert" title="High-severity diagnostics">
                    {高危诊断}
                  </span>
                )}
                {item.key === 'simulation' && 记录 && <span className="nav-dot" />}
              </button>
            ))}
          </nav>

          <div className="sidebar-foot">
            <div className="foot-row">
              <span>Scenario</span>
              <strong title={场景.name || 场景.shortName}>
                {场景.name || 场景.shortName}
              </strong>
            </div>
            <div className="foot-row">
              <span>Seed</span>
              <code>{种子}</code>
            </div>
            <div className="foot-row">
              <span>Diagnostics</span>
              <strong>
                {诊断统计.总计 === 0 ? 'none' : `${诊断统计.总计} item(s)`}
              </strong>
            </div>
            {记录 && (
              <div className="foot-outcome" style={{ color: 'var(--text)' }}>
                <span className="stat-label">Current outcome</span>
                <strong>{结局英(记录.结局.标签)}</strong>
              </div>
            )}
            <div className="foot-row">
              <span>Local save</span>
              <strong>{自动保存 ? 'on' : 'pending'}</strong>
            </div>
          </div>
        </aside>

        <main className="content">
          <div className="page-kicker">
            <span className="page-kicker-no">{当前导航.no}</span>
            <span className="page-kicker-title">{当前导航.label}</span>
            <span className="page-kicker-hint">{当前导航.hint}</span>
          </div>
          {tab === 'scenario' && (
            <ScenarioPanel
              场景={场景}
              记录={记录}
              on加载={加载场景}
              on更新设计={更新研究设计}
              on运行={运行}
              种子={种子}
              set种子={更新种子}
            />
          )}
          {tab === 'actors' && (
            <ActorPanel 场景={场景} on更新={更新场景} on运行={运行} />
          )}
          {tab === 'simulation' && (
            <SimulationPanel
              场景={场景}
              记录={记录}
              反事实基线={反事实基线}
              种子={种子}
              set种子={更新种子}
              on运行={运行}
              on更新={更新场景}
              on生成机制={提取机制}
              on前往机制={() => setTab('mechanism')}
              on反事实={运行反事实}
              on恢复基线={恢复基线}
              aiConfig={aiConfig}
            />
          )}
          {tab === 'mechanism' && (
            <MechanismPanel
              场景={场景}
              记录={记录}
              机制={机制}
              事件结果={事件机制结果}
              事件候选={事件候选}
              on更新审阅={更新候选审阅}
              on生成={提取机制}
              on更新机制={更新机制}
              诊断={诊断结果}
              on前往贝叶斯={() => setTab('bayes')}
              on前往推演={() => setTab('simulation')}
            />
          )}
          {tab === 'evidence' && (
            <EvidencePanel
              证据={证据}
              贝叶斯={贝叶斯}
              机制={机制}
              on更新证据={更新证据}
              on更新贝叶斯={更新贝叶斯}
            />
          )}
          {tab === 'bayes' && (
            <BayesPanel
              贝叶斯={贝叶斯}
              on更新={更新贝叶斯}
              记录={记录}
              证据={证据}
              on前往证据={() => setTab('evidence')}
            />
          )}
          {tab === 'montecarlo' && (
            <MonteCarloPanel
              场景={场景}
              蒙特卡洛={蒙特卡洛}
              敏感性={敏感性}
              on运行={运行稳健性}
              on敏感性={运行敏感性}
              种子={种子}
            />
          )}
          {tab === 'counterfactual' && (
            <CounterfactualPanel
              key={`cf-${场景.id}-${记录?.记录id || 'no-run'}`}
              场景={场景}
              种子={种子}
              已存结果={反事实结果}
              on结果={接收反事实结果}
              onToast={显示提示}
            />
          )}
          {tab === 'uncertainty' && (
            <UncertaintyPanel
              key={`unc-${场景.id}-${记录?.记录id || 'no-run'}`}
              场景={场景}
              种子={种子}
              已存结果={不确定性结果}
              on结果={接收不确定性结果}
              onToast={显示提示}
            />
          )}
          {tab === 'export' && (
            <ExportPanel
              场景={场景}
              记录={记录}
              机制={机制}
              机制审阅={机制审阅}
              贝叶斯={贝叶斯}
              证据={证据}
              蒙特卡洛={蒙特卡洛}
              敏感性={敏感性}
              反事实={反事实结果}
              不确定性={不确定性结果}
              备注={研究备注}
              on更新备注={更新研究备注}
              诊断={诊断结果}
              onToast={显示提示}
              on导入={导入记录}
              on前往推演={() => setTab('simulation')}
            />
          )}
          {tab === 'help' && (
            <HelpPanel
              aiConfig={aiConfig}
              on保存配置={保存配置}
              on清除配置={清除配置}
              on开始新会话={开始新会话}
            />
          )}

          {下一步 && (
            <div className="next-step-bar">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={下一步.enabled === false}
                onClick={下一步.action}
              >
                {下一步.label} →
              </button>
              <span className="next-step-hint">
                {下一步.enabled === false
                  ? 'Complete the previous step to continue'
                  : 'You can also jump directly from the left navigation'}
              </span>
            </div>
          )}
        </main>
      </div>

      <ResearchGuide
        open={导读打开}
        onClose={关闭导读}
        on演示={开始演示}
        on快速体验={快速体验}
      />

      {演示.active && (
        <DemoBar
          step={演示步骤[演示.step]}
          index={演示.step}
          total={演示步骤.length}
          onNext={演示下一步}
          onPrev={演示上一步}
          onExit={() => set演示({ active: false, step: 0 })}
        />
      )}

      {提示 && (
        <div className="toast" role="status" aria-live="polite">
          {提示}
        </div>
      )}
    </div>
  );
}
