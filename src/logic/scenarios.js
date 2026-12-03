/**
 * 预设冲突场景
 *
 * 每个场景包含：研究问题、结果变量、初始条件、行为体参数、推演参数，
 * 以及可用于教学对照的历史结局与参考文献。
 *
 * 行为体参数均为研究者的显式建模假设，不代表对真实决策者的最终判断。
 */

export const 场景库 = [
  {
    id: 'cuban-1962',
    name: 'Cuban Missile Crisis (1962)',
    shortName: 'Cuban Missile Crisis',
    era: 'Cold War · Nuclear crisis',
    tag: 'Classic case',
    background:
      'In October 1962, U.S. U-2 reconnaissance discovered Soviet medium-range ballistic missiles in Cuba. The Kennedy administration faced choices including air strikes, invasion, naval quarantine, or a diplomatic bargain; the Soviet Union and Cuba sought to protect strategic interests and regime security without triggering general war.',
    question: 'Under these modeling assumptions, why did the United States and the Soviet Union move toward a negotiated de-escalation rather than full-scale conflict?',
    outcomeVariable: 'Crisis outcome (de-escalation / stalemate / escalation)',
    时间段: '16–28 October 1962',
    时间起点: '1962-10-16',
    每回合天数: 1,
    行动集: ['concede', 'negotiate', 'signal', 'coalition', 'limited', 'full'],
    initialConditions: [
      'The United States discovered Soviet medium-range missiles in Cuba, creating a direct threat to homeland security',
      'The Soviet Union sought to shift the strategic balance while avoiding direct war with the United States',
      'Cuba sought security guarantees and feared a U.S. invasion',
      'Both sides possessed nuclear weapons, making the expected cost of general war extremely high',
    ],
    行为体: [
      {
        id: 'us',
        名称: 'United States',
        简称: 'US',
        角色: '现状维护者',
        颜色: '#5B8DEF',
        能力: 0.95,
        决心: 0.82,
        风险容忍: 0.3,
        初始信任: 0.38,
        立场: 74,
        利益: [
          { 名称: 'Homeland security', 权重: 0.5 },
          { 名称: 'Alliance credibility', 权重: 0.3 },
          { 名称: 'Avoiding nuclear war', 权重: 0.2 },
        ],
      },
      {
        id: 'ussr',
        名称: 'Soviet Union',
        简称: 'USSR',
        角色: '修正主义者',
        颜色: '#E0677A',
        能力: 0.88,
        决心: 0.74,
        风险容忍: 0.45,
        初始信任: 0.38,
        立场: 68,
        利益: [
          { 名称: 'Strategic balance', 权重: 0.45 },
          { 名称: 'Regime security', 权重: 0.3 },
          { 名称: 'Avoiding nuclear war', 权重: 0.25 },
        ],
      },
      {
        id: 'cuba',
        名称: 'Cuba',
        简称: 'CU',
        角色: '现状维护者',
        颜色: '#E3B45C',
        能力: 0.22,
        决心: 0.9,
        风险容忍: 0.62,
        初始信任: 0.2,
        立场: 82,
        利益: [
          { 名称: 'Regime survival', 权重: 0.6 },
          { 名称: 'National sovereignty', 权重: 0.3 },
          { 名称: 'Economic development', 权重: 0.1 },
        ],
      },
    ],
    parameters: {
      最大回合: 10,
      温度: 0.3,
      学习率: 0.12,
      初始紧张度: 34,
      初始合作度: 0.35,
    },
    historical: {
      outcome: '妥协降级',
      summary:
        'The United States applied a naval quarantine while preserving room for negotiation; the Soviet Union eventually withdrew the missiles, and the United States pledged not to invade Cuba and secretly removed missiles from Turkey. The crisis ended in mutual compromise.',
      keyEvents: [
        '16 October: EXCOMM began secret deliberations',
        '22 October: Kennedy publicly announced the naval quarantine',
        '24 October: Soviet ships turned back near the quarantine line',
        '26–27 October: secret diplomacy proceeded alongside public statements',
        '28 October: Khrushchev announced the withdrawal of the missiles',
      ],
      references: [
        'Allison, G. & Zelikow, P. (1999). Essence of Decision, 2nd ed.',
        'George, A. (1993). Bridging the Gap: Theory and Practice in Foreign Policy.',
      ],
    },
  },
  {
    id: 'july-1914',
    name: 'July Crisis (1914)',
    shortName: 'July Crisis',
    era: 'Eve of World War I · Alliance system',
    tag: 'Escalation case',
    background:
      'After the assassination of Archduke Franz Ferdinand in June 1914, Austria-Hungary issued an ultimatum to Serbia with German support. Russia mobilized in support of Serbia, Germany and France were drawn in, and the European great powers slid toward general war under alliance obligations and the security dilemma.',
    question: 'Under these modeling assumptions, why did the local crisis of 1914 escalate into general war?',
    outcomeVariable: 'Crisis outcome (de-escalation / stalemate / escalation)',
    时间段: '28 June–4 August 1914',
    时间起点: '1914-06-28',
    每回合天数: 3,
    行动集: ['concede', 'negotiate', 'signal', 'coalition', 'limited', 'full'],
    initialConditions: [
      'Austria-Hungary viewed the assassination as a direct challenge to imperial prestige',
      'Germany offered Austria-Hungary a "blank check" of support',
      'Russia viewed Serbia as a key foothold of influence in the Balkans',
      'Alliance obligations and mobilization timetables compressed diplomatic space',
      'All sides feared that concessions would damage long-term credibility',
    ],
    行为体: [
      {
        id: 'austria',
        名称: 'Austria-Hungary',
        简称: 'AH',
        角色: '修正主义者',
        颜色: '#D98B4A',
        能力: 0.55,
        决心: 0.82,
        风险容忍: 0.55,
        初始信任: 0.2,
        立场: 86,
        利益: [
          { 名称: 'Imperial prestige', 权重: 0.5 },
          { 名称: 'Balkan influence', 权重: 0.35 },
          { 名称: 'Regime stability', 权重: 0.15 },
        ],
      },
      {
        id: 'serbia',
        名称: 'Serbia',
        简称: 'RS',
        角色: '现状维护者',
        颜色: '#9B7BD6',
        能力: 0.28,
        决心: 0.92,
        风险容忍: 0.7,
        初始信任: 0.15,
        立场: 84,
        利益: [
          { 名称: 'National sovereignty', 权重: 0.55 },
          { 名称: 'National unification', 权重: 0.3 },
          { 名称: 'Great-power protection', 权重: 0.15 },
        ],
      },
      {
        id: 'russia',
        名称: 'Russia',
        简称: 'RU',
        角色: '现状维护者',
        颜色: '#6FB3A8',
        能力: 0.78,
        决心: 0.78,
        风险容忍: 0.5,
        初始信任: 0.22,
        立场: 78,
        利益: [
          { 名称: 'Balkan influence', 权重: 0.45 },
          { 名称: 'Great-power status', 权重: 0.35 },
          { 名称: 'Alliance credibility', 权重: 0.2 },
        ],
      },
      {
        id: 'germany',
        名称: 'Germany',
        简称: 'DE',
        角色: '盟友',
        颜色: '#C95C5C',
        能力: 0.92,
        决心: 0.9,
        风险容忍: 0.58,
        初始信任: 0.18,
        立场: 85,
        利益: [
          { 名称: 'Alliance credibility', 权重: 0.4 },
          { 名称: 'Strategic initiative', 权重: 0.4 },
          { 名称: 'Domestic politics', 权重: 0.2 },
        ],
      },
      {
        id: 'france',
        名称: 'France',
        简称: 'FR',
        角色: '盟友',
        颜色: '#5C8FC9',
        能力: 0.8,
        决心: 0.76,
        风险容忍: 0.48,
        初始信任: 0.26,
        立场: 76,
        利益: [
          { 名称: 'Alliance credibility', 权重: 0.45 },
          { 名称: 'Homeland security', 权重: 0.35 },
          { 名称: 'Colonial interests', 权重: 0.2 },
        ],
      },
    ],
    parameters: {
      最大回合: 12,
      温度: 0.34,
      学习率: 0.1,
      初始紧张度: 42,
      初始合作度: 0.25,
    },
    historical: {
      outcome: '冲突升级',
      summary:
        'Austria-Hungary declared war on Serbia, Russia mobilized, Germany declared war on Russia and France and invaded Belgium, and Britain entered the war. The local crisis escalated into World War I within weeks.',
      keyEvents: [
        '28 June: Archduke Franz Ferdinand was assassinated in Sarajevo',
        '23 July: Austria-Hungary issued an ultimatum to Serbia',
        '28 July: Austria-Hungary declared war on Serbia',
        '30 July: Russia ordered general mobilization',
        '1–4 August: Germany declared war on Russia and France and invaded Belgium',
      ],
      references: [
        'Tuchman, B. (1962). The Guns of August.',
        'Clark, C. (2012). The Sleepwalkers: How Europe Went to War in 1914.',
        'Jervis, R. (1976). Perception and Misperception in International Politics.',
      ],
    },
  },
  {
    id: 'us-japan-semiconductor-1986',
    name: 'U.S.–Japan Semiconductor Dispute (1986)',
    shortName: 'U.S.–Japan Semiconductors',
    era: 'Cold War · Technology trade',
    tag: 'Industry case',
    background:
      'In the mid-1980s, Japanese semiconductor firms expanded rapidly in the memory-chip market, and U.S. industry accused Japan of closing its market and dumping in the United States. The United States applied pressure under Section 301, while Japan accepted voluntary export restraints and a larger U.S. chip market share in exchange for an agreement; the two allies de-escalated the industrial conflict within their alliance framework.',
    question: 'Under these modeling assumptions, why did the U.S.–Japan semiconductor dispute end with Japanese concessions and a bilateral agreement?',
    outcomeVariable: 'Crisis outcome (compromise / stalemate / escalation)',
    时间段: '1 June 1985–2 September 1986',
    时间起点: '1985-06-01',
    每回合天数: 45,
    行动集: ['concede', 'negotiate', 'signal', 'coalition', 'delay', 'legal', 'sanction'],
    行动别名: {
      concede: { 标签: 'Concede', 说明: 'Accept voluntary export restraints or market-share arrangements' },
      negotiate: { 标签: 'Trade consultation', 说明: 'Negotiate market access and export rules' },
      signal: { 标签: 'Public warning', 说明: 'Apply public pressure and signal retaliation' },
      coalition: { 标签: 'Alliance coordination', 说明: 'Mobilize allies and domestic industry coalitions' },
      delay: { 标签: 'Delay', 说明: 'Pause and wait for the other side to move' },
      legal: { 标签: 'Section 301 investigation', 说明: 'Investigate, file, or seek a rules-based ruling under Section 301' },
      sanction: { 标签: 'Tariffs and export restrictions', 说明: 'Impose tariffs, quotas, or export controls' },
    },
    initialConditions: [
      'Japanese firms kept gaining DRAM market share, and U.S. industry pushed the government to pressure Japan',
      'The United States used a Section 301 investigation and retaliatory tariffs as leverage to demand market opening',
      'Japan depended on U.S. security protection and export markets, and preferred concessions to preserve alliance stability',
      'The two countries had structural disagreements over industrial policy and trade rules',
    ],
    行为体: [
      {
        id: 'us',
        名称: 'United States',
        简称: 'US',
        角色: '现状维护者',
        颜色: '#5B8DEF',
        能力: 0.9,
        决心: 0.75,
        风险容忍: 0.3,
        初始信任: 0.45,
        立场: 72,
        利益: [
          { 名称: 'Market access', 权重: 0.5 },
          { 名称: 'Technological advantage', 权重: 0.3 },
          { 名称: 'Alliance coordination', 权重: 0.2 },
        ],
      },
      {
        id: 'jp',
        名称: 'Japan',
        简称: 'JP',
        角色: '盟友',
        颜色: '#E0677A',
        能力: 0.7,
        决心: 0.45,
        风险容忍: 0.25,
        初始信任: 0.55,
        立场: 62,
        利益: [
          { 名称: 'Industrial autonomy', 权重: 0.45 },
          { 名称: 'Export markets', 权重: 0.35 },
          { 名称: 'Alliance relationship', 权重: 0.2 },
        ],
      },
    ],
    parameters: {
      最大回合: 10,
      温度: 0.3,
      学习率: 0.1,
      初始紧张度: 55,
      初始合作度: 0.35,
    },
    historical: {
      outcome: '妥协降级',
      summary:
        'In September 1986 the United States and Japan signed a semiconductor trade agreement: Japan accepted anti-dumping measures and a larger U.S. chip market share, and the United States suspended retaliatory tariffs. The dispute de-escalated temporarily while industrial competition continued.',
      keyEvents: [
        'June 1985: the U.S. Semiconductor Industry Association filed a Section 301 petition',
        'September 1985: the United States and Japan began semiconductor trade talks',
        'July 1986: the two sides agreed on an agreement framework',
        '2 September 1986: the U.S.–Japan semiconductor trade agreement was signed',
        'April 1987: the United States imposed retaliatory tariffs over third-country dumping',
      ],
      references: [
        'Tyson, L. (1992). Who\'s Bashing Whom? Trade Conflict in High-Technology Industries.',
        'Flamm, K. (1996). Mismanaged Trade? Strategic Policy and the Semiconductor Industry.',
        'Public historical records and U.S.–Japan government documents.',
      ],
    },
  },
];

export function 按id获取场景(id) {
  return 场景库.find((s) => s.id === id) || 场景库[0];
}

/** 深拷贝场景，保证 UI 编辑不会污染模块级预设。 */
export function 克隆场景(场景) {
  return JSON.parse(JSON.stringify(场景));
}

/** 创建一份空白的自定义场景骨架。 */
export function 创建空白场景() {
  return {
    id: `custom-${Date.now()}`,
    name: 'Custom scenario',
    shortName: 'Custom scenario',
    era: 'Custom',
    tag: 'Custom',
    background: 'Describe the conflict background.',
    question: 'State the research question.',
    outcomeVariable: 'State the outcome variable.',
    时间段: '',
    时间起点: '',
    每回合天数: 1,
    initialConditions: ['Initial condition one', 'Initial condition two'],
    行为体: [
      {
        id: 'actor-1', 名称: 'Actor One', 简称: 'A', 角色: '现状维护者', 颜色: '#5B8DEF',
        能力: 0.7, 决心: 0.7, 风险容忍: 0.4, 初始信任: 0.4, 立场: 65,
        利益: [{ 名称: 'Security', 权重: 0.5 }, { 名称: 'Reputation', 权重: 0.3 }, { 名称: 'Economy', 权重: 0.2 }],
      },
      {
        id: 'actor-2', 名称: 'Actor Two', 简称: 'B', 角色: '修正主义者', 颜色: '#E0677A',
        能力: 0.6, 决心: 0.75, 风险容忍: 0.5, 初始信任: 0.35, 立场: 72,
        利益: [{ 名称: 'Claim', 权重: 0.5 }, { 名称: 'Regional influence', 权重: 0.3 }, { 名称: 'Domestic politics', 权重: 0.2 }],
      },
    ],
    parameters: { 最大回合: 10, 温度: 0.32, 学习率: 0.12, 初始紧张度: 30, 初始合作度: 0.4 },
    historical: null,
  };
}
