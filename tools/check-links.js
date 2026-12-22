// Checks that every local file referenced by the pages, the stylesheet and the service worker exists.
// Usage: node tools/check-links.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILES = [
  'index.html', 'getting-started.html', 'tutorial.html', 'practice.html',
  'resources.html', 'offline.html', 'css/styles.css', 'sw.js',
];
const PATTERN = /(?:src|href|poster)="(?!https?:|#|data:)([^"]+)"|url\("\.\.\/([^"]+)"\)|'((?:images|icons|media|js|css|vendor|samples)\/[^']+)'/g;

const missing = [];
for (const file of FILES) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  for (const match of source.matchAll(PATTERN)) {
    const target = (match[1] || match[2] || match[3]).split('#')[0];
    if (!fs.existsSync(path.join(ROOT, target))) missing.push(`${file} -> ${target}`);
  }
}

console.log(missing.length ? 'MISSING:\n' + missing.join('\n') : 'All referenced files exist.');
process.exit(missing.length ? 1 : 0);
