// node tools/render-reel2.mjs <data.json> <out.mp4> [t1,t2,...]  -> stills only when times given
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [,, dataPath, out, stills] = process.argv;
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const lib = fs.readFileSync(new URL('./reel2.js', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<html><body style="margin:0;background:#000"><canvas id=c width=1080 height=1920></canvas></body></html>');
await page.evaluate(async ({ lib, data }) => {
  window.R = (0, eval)('(' + lib + ')')(); window.D = data;
  window.X = document.getElementById('c').getContext('2d');
  await document.fonts.load("900 40px Inter"); await document.fonts.load("700 40px Inter"); await document.fonts.load("40px 'Noto Color Emoji'");
}, { lib, data });
const frame = (t) => page.evaluate((t) => { R.draw(X, D, t); return X.canvas.toDataURL('image/jpeg', 0.92).slice(23); }, t);
if (stills) {
  for (const t of stills.split(',').map(Number)) fs.writeFileSync(`${out}-${t}.jpg`, Buffer.from(await frame(t), 'base64'));
} else {
  const fps = 30, n = Math.round(data.end * fps);
  const tmp = out.replace(/\.mp4$/, '.tmp.mp4');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    const ok = ff.stdin.write(Buffer.from(await frame(i / fps), 'base64'));
    if (!ok) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  if (code === 0) fs.renameSync(tmp, out); else { console.error('ffmpeg failed', code); process.exit(1); }
  console.log('frames', n);
}
await browser.close();
