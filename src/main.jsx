import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { 应用界面模型版本 } from './logic/uiModelVersion.js';
import './styles.css';

// The shipped browser application is the v2 PRNG release. The library default
// stays v1 so frozen v1 tests and archived results are not silently changed.
应用界面模型版本();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
