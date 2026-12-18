// Aaj Tech reel3d renderer: deterministic frame-by-frame Three.js render in headless Chromium (software WebGL).
// Usage:
//   node render-reel3d.mjs <data.json> <outDir> --stills 2,12,22         -> outDir/still-<t>.jpg
//   node render-reel3d.mjs <data.json> <outDir> --frames [--workers 2] [--from F --to F] [--fps 30]
//   then: ffmpeg -framerate 30 -i outDir/frames/f_%05d.jpg -c:v libx264 -pix_fmt yuv420p visual.mp4
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // global install (NODE_PATH)

const KIT = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dataPath = args[0], outDir = args[1];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const fps = +opt('fps', data.fps || 30);
fs.mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(KIT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(KIT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--enable-webgl'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(url); await page.waitForFunction(() => window.__ready === true);
  const n = await page.evaluate((d) => window.setup(d), data);
  if (!n) throw new Error('setup failed');
  return page;
}
const shot = async (page, t, file) => { await page.evaluate((t) => window.renderAt(t), t); await page.screenshot({ path: file, type: 'jpeg', quality: 92 }); };

try {
  if (opt('stills')) {
    const page = await openPage();
    for (const t of String(opt('stills')).split(',').map(Number)) {
      const t0 = Date.now(); await shot(page, t, path.join(outDir, `still-${t.toFixed(2)}.jpg`)); console.log('still', t, (Date.now() - t0) + 'ms');
    }
  } else if (opt('frames')) {
    const total = Math.ceil(data.end * fps), from = +opt('from', 0), to = +opt('to', total);
    const W = +opt('workers', 1), fdir = path.join(outDir, 'frames'); fs.mkdirSync(fdir, { recursive: true });
    const per = Math.ceil((to - from) / W); const t0 = Date.now(); let done = 0;
    await Promise.all(Array.from({ length: W }, async (_, w) => {
      const page = await openPage();
      for (let f = from + w * per; f < Math.min(to, from + (w + 1) * per); f++) {
        const file = path.join(fdir, `f_${String(f).padStart(5, '0')}.jpg`);
        if (fs.existsSync(file) && fs.statSync(file).size > 1000) { done++; continue; } // resumable
        await shot(page, f / fps, file); done++;
        if (done % 60 === 0) { const el = (Date.now() - t0) / 1000; console.log(`${done}/${to - from} frames, ${el.toFixed(0)}s, eta ${((to - from - done) * el / done).toFixed(0)}s`); }
      }
    }));
    console.log('frames done in', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
} finally { await browser.close(); server.close(); }
