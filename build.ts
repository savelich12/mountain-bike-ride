import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'fs';

// Simple build: inline css/js into a single HTML file for easy download/open.
const html = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const js = readFileSync('public/game.js', 'utf8');

const bundled = html
  .replace('<link rel="stylesheet" href="style.css" />', () => `<style>\n${css}\n</style>`)
  .replace('<script src="game.js"></script>', () => `<script>\n${js}\n</script>`);

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', bundled, 'utf8');
writeFileSync('mountain-bike.html', bundled, 'utf8');
// Keep a copy named clicker.html only if it existed as legacy? No, overwrite with new game for convenience.
writeFileSync('clicker.html', bundled, 'utf8');

const assets = [
  'manifest.webmanifest',
  'sw.js',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  'apple-touch-icon.png',
];
for (const a of assets) {
  if (existsSync(`public/${a}`)) {
    cpSync(`public/${a}`, `dist/${a}`);
  }
}

console.log(`Готово: dist/index.html и mountain-bike.html (${(bundled.length / 1024).toFixed(1)} КБ)`);
