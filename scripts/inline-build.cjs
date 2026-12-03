const fs = require('fs');
const path = require('path');

const proDir = path.join(__dirname, '..');
const assetsDir = path.join(proDir, 'dist-standalone', 'assets');

const files = fs.readdirSync(assetsDir);
const jsFile = files.find((f) => f.endsWith('.js'));
const cssFile = files.find((f) => f.endsWith('.css'));
if (!jsFile) {
  console.error('No JS file in dist-standalone/assets');
  process.exit(1);
}

const js = fs
  .readFileSync(path.join(assetsDir, jsFile), 'utf-8')
  .replace(/<\/script>/g, '<\\/script>');
const css = cssFile ? fs.readFileSync(path.join(assetsDir, cssFile), 'utf-8') : '';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="CrisisTrace: a browser-based research workbench integrating multi-agent crisis simulation and Bayesian process tracing. Local by default; no cloud API required.">
<title>CrisisTrace · Crisis Analysis Workbench</title>
${css ? `<style>${css}</style>` : ''}
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>`;

const outPath = path.join(proDir, 'CrisisTrace.html');
fs.writeFileSync(outPath, html);
console.log(`Created: ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(0)} KB)`);
