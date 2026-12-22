// Prints the theme for the next reel: the one used longest ago (never used counts as oldest) among all reels in media/.
// Usage: node tools/reel3d/pick-theme.mjs [mediaDir]   (default ../../media relative to this file)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { THEME_NAMES } from './themes.js';
const dir = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../media');
const last = Object.fromEntries(THEME_NAMES.map((n) => [n, '']));
for (const f of fs.readdirSync(dir).sort()) {
  const p = path.join(dir, f, 'reel3d-data.json'); if (!fs.existsSync(p)) continue;
  const th = JSON.parse(fs.readFileSync(p, 'utf8')).theme || 'saffron-night'; if (th in last) last[th] = f;
}
const pick = THEME_NAMES.slice().sort((a, b) => (last[a] < last[b] ? -1 : last[a] > last[b] ? 1 : THEME_NAMES.indexOf(a) - THEME_NAMES.indexOf(b)))[0];
console.log(pick);
for (const n of THEME_NAMES) console.error(`  ${n.padEnd(14)} last used: ${last[n] || 'never'}`);
