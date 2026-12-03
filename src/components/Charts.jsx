import React, { useId } from 'react';
import { 结局英, 英文效用项 } from '../i18n/en.js';

const 英文信念指标 = { 信任: 'Trust', 敌意信念: 'Hostility belief' };

export const 结局配色 = {
  妥协降级: '#1c6b43',
  危机降级: '#0a607f',
  僵持: '#64748b',
  不对称妥协: '#5b3f8c',
  持续对抗: '#8a4f0f',
  冲突升级: '#a52f28',
  未运行: '#6b7988',
};

function 坐标(i, n, 左, 右) {
  if (n <= 1) return 左 + (右 - 左) / 2;
  return 左 + (i * (右 - 左)) / (n - 1);
}

/** 紧张度轨迹图 */
export function TensionChart({ turns = [], height = 240 }) {
  const 渐变id = useId().replace(/:/g, '');
  if (!turns.length) return null;

  const W = 760;
  const H = height;
  const pad = { 左: 42, 右: 20, 上: 20, 下: 32 };
  const n = turns.length;
  const x = (i) => 坐标(i, n, pad.左, W - pad.右);
  const y = (v) => pad.上 + (1 - v / 100) * (H - pad.上 - pad.下);

  const 点 = turns.map((t, i) => [x(i), y(t.紧张度)]);
  const 线 = 点.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const 面积 =
    线 +
    ` L${点[点.length - 1][0].toFixed(1)},${y(0).toFixed(1)}` +
    ` L${点[0][0].toFixed(1)},${y(0).toFixed(1)} Z`;
  const 标签间隔 = Math.max(1, Math.ceil(n / 8));
  const 峰值索引 = turns.reduce(
    (best, t, i) => (t.紧张度 > turns[best].紧张度 ? i : best),
    0,
  );
  const 转折索引 = turns.reduce(
    (best, t, i) =>
      Math.abs(t.紧张度变化) > Math.abs(turns[best].紧张度变化) ? i : best,
    0,
  );
  const 文本锚点 = (px) => (px > W - 90 ? 'end' : px < 80 ? 'start' : 'middle');

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tension trajectory">
      <defs>
        <linearGradient id={`紧张度渐变-${渐变id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.26" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={pad.左} x2={W - pad.右} y1={y(v)} y2={y(v)} className="chart-grid" />
          <text x={pad.左 - 8} y={y(v) + 4} className="chart-axis" textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      <line x1={pad.左} x2={W - pad.右} y1={y(70)} y2={y(70)} className="chart-threshold" />
      <text x={W - pad.右} y={y(70) - 6} className="chart-threshold-label" textAnchor="end">
        Reference line 70 · illustrative only
      </text>
      <path d={面积} fill={`url(#紧张度渐变-${渐变id})`} className="chart-area-anim" />
      <path
        d={线}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        pathLength="1"
        className="chart-line-anim"
      />
      {点.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="3.4" fill="var(--chart-dot)" stroke="var(--accent)" strokeWidth="2">
          <title>{`Round ${turns[i].Round}: tension ${turns[i].紧张度}`}</title>
        </circle>
      ))}
      <g className="chart-annotation">
        <line
          x1={点[峰值索引][0]}
          x2={点[峰值索引][0]}
          y1={点[峰值索引][1]}
          y2={y(0)}
          className="chart-guide"
        />
        <circle
          cx={点[峰值索引][0]}
          cy={点[峰值索引][1]}
          r="7"
          className="chart-peak-ring"
        />
        <text
          x={点[峰值索引][0]}
          y={Math.max(12, 点[峰值索引][1] - 14)}
          textAnchor={文本锚点(点[峰值索引][0])}
        >
          Peak {turns[峰值索引].紧张度}
        </text>
      </g>
      {转折索引 !== 峰值索引 && (
        <g className="chart-annotation chart-annotation-turn">
          <line
            x1={点[转折索引][0]}
            x2={点[转折索引][0]}
            y1={点[转折索引][1]}
            y2={y(0)}
            className="chart-guide"
          />
          <circle
            cx={点[转折索引][0]}
            cy={点[转折索引][1]}
            r="5.5"
            className="chart-turn-ring"
          />
          <text
            x={点[转折索引][0]}
            y={Math.min(H - pad.下 - 3, 点[转折索引][1] + 19)}
            textAnchor={文本锚点(点[转折索引][0])}
          >
            Turning point {turns[转折索引].紧张度变化 >= 0 ? '+' : ''}
            {turns[转折索引].紧张度变化}
          </text>
        </g>
      )}
      {turns.map((t, i) =>
        i % 标签间隔 === 0 || i === n - 1 ? (
          <text key={`x-${i}`} x={x(i)} y={H - 8} className="chart-axis" textAnchor="middle">
            {t.时间 ? t.时间.slice(5) : t.Round}
          </text>
        ) : null,
      )}
      <text x={pad.左} y={H - 8} className="chart-axis" textAnchor="start" opacity="0">
        Round
      </text>
    </svg>
  );
}

/** 各行为体行动强度轨迹 */
export function ActorAggressionChart({ turns = [], actors = [] }) {
  if (!turns.length || !actors.length) return null;
  const W = 760;
  const H = 220;
  const pad = { 左: 42, 右: 20, 上: 20, 下: 32 };
  const n = turns.length;
  const x = (i) => 坐标(i, n, pad.左, W - pad.右);
  const y = (v) => pad.上 + (1 - v) * (H - pad.上 - pad.下);

  return (
    <div className="chart-block">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Action intensity trajectory">
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={pad.左} x2={W - pad.右} y1={y(v)} y2={y(v)} className="chart-grid" />
            <text x={pad.左 - 8} y={y(v) + 4} className="chart-axis" textAnchor="end">
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        {actors.map((actor) => {
          const 值 = turns.map((t) => {
            const 动作 = t.动作.find((m) => m.行为体id === actor.id);
            return 动作 ? 动作.攻击性 : 0;
          });
          const d = 值
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={actor.id}
              d={d}
              fill="none"
              stroke={actor.颜色}
              strokeWidth="2"
              strokeLinejoin="round"
              opacity="0.92"
            />
          );
        })}
        {turns.map((t, i) =>
          i % Math.max(1, Math.ceil(n / 8)) === 0 || i === n - 1 ? (
            <text key={`x-${i}`} x={x(i)} y={H - 8} className="chart-axis" textAnchor="middle">
              {t.时间 ? t.时间.slice(5) : t.Round}
            </text>
          ) : null,
        )}
      </svg>
      <div className="chart-legend">
        {actors.map((a) => (
          <span key={a.id} className="legend-item">
            <span className="legend-dot" style={{ background: a.颜色 }} />
            {a.名称}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 信任或敌意信念的逐Round演化 */
export function BeliefChart({ turns = [], actors = [], metric = '信任', height = 170 }) {
  if (!turns.length || !actors.length) return null;
  if (!turns.some((t) => Array.isArray(t.信念))) return null;
  const W = 760;
  const H = height;
  const pad = { 左: 42, 右: 20, 上: 16, 下: 28 };
  const n = turns.length;
  const x = (i) => 坐标(i, n, pad.左, W - pad.右);
  const y = (v) => pad.上 + (1 - v) * (H - pad.上 - pad.下);

  return (
    <div className="chart-block">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${英文信念指标[metric] || metric} over time`}>
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={pad.左} x2={W - pad.右} y1={y(v)} y2={y(v)} className="chart-grid" />
            <text x={pad.左 - 8} y={y(v) + 4} className="chart-axis" textAnchor="end">
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        {actors.map((actor) => {
          const 值 = turns.map((t) => {
            const 快照 = (t.信念 || []).find((b) => b.id === actor.id);
            return 快照 ? 快照[metric] ?? 0 : 0;
          });
          const d = 值
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={actor.id}
              d={d}
              fill="none"
              stroke={actor.颜色}
              strokeWidth="2"
              strokeLinejoin="round"
              opacity="0.92"
            />
          );
        })}
        {turns.map((t, i) =>
          i % Math.max(1, Math.ceil(n / 8)) === 0 || i === n - 1 ? (
            <text key={`x-${i}`} x={x(i)} y={H - 8} className="chart-axis" textAnchor="middle">
              {t.时间 ? t.时间.slice(5) : t.Round}
            </text>
          ) : null,
        )}
      </svg>
      <div className="chart-legend">
        <span className="legend-item legend-caption">{英文信念指标[metric] || metric} (0–1)</span>
        {actors.map((a) => (
          <span key={a.id} className="legend-item">
            <span className="legend-dot" style={{ background: a.颜色 }} />
            {a.名称}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 结局分布条形图 */
export function DistributionBars({ data = [] }) {
  if (!data.length) return null;
  const 最大 = Math.max(...data.map((d) => d.次数), 1);
  return (
    <div className="dist-bars">
      {data.map((d) => (
        <div className="dist-row" key={d.标签}>
          <span className="dist-label">{结局英(d.标签)}</span>
          <div className="dist-track">
            <div
              className="dist-fill"
              style={{
                width: `${Math.max(2, (d.次数 / 最大) * 100)}%`,
                background: 结局配色[d.标签] || '#64748b',
              }}
            />
          </div>
          <span className="dist-value">
            {d.次数} · {(d.占比 * 100).toFixed(1)}%
          </span>
        </div>
      ))}
    </div>
  );
}

/** 多条紧张度样本轨迹 */
export function SampleTrajectories({ paths = [], height = 190 }) {
  if (!paths.length) return null;
  const W = 760;
  const H = height;
  const pad = { 左: 42, 右: 20, 上: 16, 下: 24 };
  const 最长 = Math.max(...paths.map((p) => p.length), 1);
  const x = (i) => 坐标(i, 最长, pad.左, W - pad.右);
  const y = (v) => pad.上 + (1 - v / 100) * (H - pad.上 - pad.下);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sample trajectories">
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={pad.左} x2={W - pad.右} y1={y(v)} y2={y(v)} className="chart-grid" />
          <text x={pad.左 - 8} y={y(v) + 4} className="chart-axis" textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {paths.map((p, idx) => (
        <path
          key={idx}
          d={p.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}
          fill="none"
          stroke={idx < 6 ? 'var(--cyan)' : 'var(--accent)'}
          strokeWidth="1.2"
          opacity="0.22"
        />
      ))}
    </svg>
  );
}

/** 小型水平条，用于效用分解 */
export function UtilityBars({ breakdown = {} }) {
  const 项 = Object.entries(breakdown);
  const 最大 = Math.max(...项.map(([, v]) => Math.abs(v)), 0.001);
  return (
    <div className="util-bars">
      {项.map(([k, v]) => (
        <div className="util-row" key={k}>
          <span className="util-label">{英文效用项[k] || k}</span>
          <div className="util-track">
            <div
              className={`util-fill ${v >= 0 ? 'pos' : 'neg'}`}
              style={{ width: `${(Math.abs(v) / 最大) * 100}%` }}
            />
          </div>
          <span className={`util-value ${v >= 0 ? 'pos' : 'neg'}`}>
            {v >= 0 ? '+' : ''}
            {v.toFixed(4)}
          </span>
        </div>
      ))}
    </div>
  );
}
