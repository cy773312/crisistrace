import React from 'react';
import { 清除会话 } from '../logic/sessionStore.js';

/**
 * 顶层错误边界：任何渲染异常都不会留下白屏。
 * 用户可以先重载；若问题持续，可清除本地会话后重新开始。
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 错误: null };
  }

  static getDerivedStateFromError(错误) {
    return { 错误 };
  }

  componentDidCatch(错误, 信息) {
    // 仅输出到控制台，便于研究者或开发者复核；不上报任何服务器。
    console.error('CrisisTrace render error:', 错误, 信息);
  }

  Reload = () => {
    if (typeof window !== 'undefined') window.location.reload();
  };

  清除并重载 = () => {
    清除会话();
    this.Reload();
  };

  render() {
    if (this.state.错误) {
      const 详情 = String(
        this.state.错误?.stack || this.state.错误?.message || this.state.错误,
      );
      return (
        <div className="error-screen">
          <div className="error-card">
            <span className="error-kicker">Unexpected interface error</span>
            <h1>Safe recovery is available</h1>
            <p>
              This is a frontend-only application, and data may already be autosaved locally. Try reloading first; if the problem persists, clear the local session and start again. Clearing does not affect files you have already exported.
            </p>
            <details>
              <summary>Error details</summary>
              <pre>{详情}</pre>
            </details>
            <div className="row gap-sm">
              <button type="button" className="btn btn-primary" onClick={this.Reload}>
                Reload
              </button>
              <button type="button" className="btn btn-ghost" onClick={this.清除并重载}>
                Clear local session and reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
