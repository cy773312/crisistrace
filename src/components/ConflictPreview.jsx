import React from 'react';

const 示例轨迹 = [26, 39, 56, 82, 88, 81, 52, 42, 33, 27];
const 行为体 = [
  { 名称: 'United States', 颜色: '#5B8DEF', 立场: 74 },
  { 名称: 'Soviet Union', 颜色: '#E0677A', 立场: 68 },
  { 名称: 'Cuba', 颜色: '#E3B45C', 立场: 82 },
];

/**
 * 欢迎页的静态产品预览。
 * 数据来自古巴导弹危机种子 22 的示例轨迹，仅用于说明界面，不代表实时推演。
 */
export default function ConflictPreview() {
  const W = 420;
  const H = 150;
  const pad = { 左: 10, 右: 16, 上: 18, 下: 18 };
  const x = (i) => pad.左 + (i * (W - pad.左 - pad.右)) / (示例轨迹.length - 1);
  const y = (v) => pad.上 + (1 - v / 100) * (H - pad.上 - pad.下);
  const 点 = 示例轨迹.map((v, i) => [x(i), y(v)]);
  const 线 = 点.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const 面积 =
    线 +
    ` L${点[点.length - 1][0].toFixed(1)},${y(0).toFixed(1)}` +
    ` L${点[0][0].toFixed(1)},${y(0).toFixed(1)} Z`;
  const 峰值 = 示例轨迹.indexOf(Math.max(...示例轨迹));

  return (
    <div className="preview-card" aria-label="Example simulation preview">
      <div className="preview-head">
        <span className="preview-live">
          <span className="pulse-dot" /> Example simulation
        </span>
        <span className="preview-title">Cuban Missile Crisis · Seed 22</span>
      </div>

      <div className="preview-actors-head">
        <span>Actors</span>
        <span>Initial position 0–100</span>
      </div>
      <div className="preview-actors">
        {行为体.map((a) => (
          <div className="preview-actor" key={a.名称}>
            <span className="preview-actor-name">
              <span className="legend-dot" style={{ background: a.颜色 }} />
              {a.名称}
            </span>
            <span className="preview-stance-track">
              <span
                className="preview-stance-fill"
                style={{ width: `${a.立场}%`, background: a.颜色 }}
              />
            </span>
            <span className="preview-stance-value">{a.立场}</span>
          </div>
        ))}
      </div>

      <svg className="preview-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Example tension trajectory">
        <defs>
          <linearGradient id="preview-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[25, 50, 75].map((v) => (
          <line key={v} x1={pad.左} x2={W - pad.右} y1={y(v)} y2={y(v)} className="chart-grid" />
        ))}
        <path d={面积} fill="url(#preview-fill)" />
        <path
          d={线}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          pathLength="1"
          className="preview-line"
        />
        <circle cx={点[峰值][0]} cy={点[峰值][1]} r="4.5" fill="var(--chart-dot)" stroke="var(--accent)" strokeWidth="2.4" className="preview-peak" />
        <line
          x1={点[峰值][0]}
          x2={点[峰值][0]}
          y1={点[峰值][1]}
          y2={y(0)}
          className="chart-threshold"
          opacity="0.5"
        />
        <text x={点[峰值][0]} y={点[峰值][1] - 10} className="preview-peak-label" textAnchor="middle">
          Peak 88
        </text>
        <text x={pad.左} y={H - 3} className="chart-axis">Tension</text>
        <text x={W - pad.右} y={H - 3} className="chart-axis" textAnchor="end">Round</text>
      </svg>

      <div className="preview-flow">
        <span>Local decisions</span>
        <em>→</em>
        <span>Crisis trajectory</span>
        <em>→</em>
        <span>Candidate mechanisms</span>
      </div>
      <p className="preview-note">Same scenario + parameters + seed = the same trajectory · example only</p>
    </div>
  );
}
