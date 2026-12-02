// Render Aaj Tech visuals in headless Chrome using the same template library
// (assets/aajlib.js) that the Instagram browser flow uses, so every platform
// gets identical designs.
//
// Usage: node tools/render.mjs posts/<slug>.json            -> media/<slug>/
//   post  (has "carousel"): slide-1.jpg … slide-N.jpg, story.jpg, carousel.pdf, post-reel.mp4
//   reel  (has "reel"):     reel.mp4 (H.264 + AAC), cover.jpg, story.jpg
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { PDFDocument } from '/opt/npm-tools/node_modules/pdf-lib/cjs/index.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const postPath = path.resolve(process.argv[2] || '');
if (!fs.existsSync(postPath)) { console.error('usage: node tools/render.mjs posts/<slug>.json'); process.exit(1); }
const post = JSON.parse(fs.readFileSync(postPath, 'utf8'));
const slug = path.basename(postPath, '.json');
const out = path.join(root, 'media', slug);
fs.mkdirSync(out, { recursive: true });
const lib = fs.readFileSync(path.join(root, 'assets', 'aajlib.js'), 'utf8');

const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
await page.evaluate((src) => { window.AAJ = (0, eval)('(' + src + ')')(); }, lib);

const jpgs = async (fnBody, arg) => {
  const list = await page.evaluate(async ({ fnBody, arg }) => {
    const canvases = await (new Function('arg', fnBody))(arg);
    return canvases.map((c) => c.toDataURL('image/jpeg', 0.9).slice(23));
  }, { fnBody, arg });
  return list.map((b) => Buffer.from(b, 'base64'));
};
const write = (name, buf) => { fs.writeFileSync(path.join(out, name), buf); return name; };
const files = [];

if (post.carousel) {
  const slides = await jpgs('return AAJ.carousel(arg);', post.carousel);
  slides.forEach((b, i) => files.push(write(`slide-${i + 1}.jpg`, b)));
  const [story] = await jpgs("const c=AAJ.carousel(arg); return [AAJ.story(c[0],{label:'NEW POST'})];", post.carousel);
  files.push(write('story.jpg', story));
  const pdf = await PDFDocument.create();
  for (const b of slides) {
    const img = await pdf.embedJpg(b);
    pdf.addPage([1080, 1350]).drawImage(img, { x: 0, y: 0, width: 1080, height: 1350 });
  }
  pdf.setTitle(post.headline ? post.headline.replace(/\*/g, '') : 'Aaj Tech');
  files.push(write('carousel.pdf', Buffer.from(await pdf.save())));
  // Instagram version: the slides as a ~25 s reel with background music.
  const b64 = await page.evaluate(async (d) => {
    const blob = await AAJ.slideshow(AAJ.carousel(d));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, post.carousel);
  const raw = path.join(out, 'post_raw.mp4');
  fs.writeFileSync(raw, Buffer.from(b64, 'base64'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(out, 'post-reel.mp4')]);
  fs.unlinkSync(raw);
  files.push('post-reel.mp4');
}

if (post.reel) {
  const coverData = {
    category: 'Tech news in 60s', date: post.reel.date, emoji: '⚡',
    headline: "Today's *top tech stories* in 60 seconds",
    sub: (post.reel.items || []).slice(0, 3).map((i) => i.cat).join(' · '),
  };
  const [cover, story] = await jpgs(
    "const c=AAJ.cover(arg,1); return [c, AAJ.story(c,{label:'NEW REEL', line1:'Watch the reel on our page 👆'})];",
    coverData,
  );
  files.push(write('cover.jpg', cover), write('story.jpg', story));
  const b64 = await page.evaluate(async (d) => {
    const blob = await AAJ.reel(d);
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, post.reel);
  const raw = path.join(out, 'reel_raw.mp4');
  fs.writeFileSync(raw, Buffer.from(b64, 'base64'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(out, 'reel.mp4')]);
  fs.unlinkSync(raw);
  files.push('reel.mp4');
}

await browser.close();
for (const f of files) console.log(`media/${slug}/${f}  ${(fs.statSync(path.join(out, f)).size / 1024).toFixed(0)} KB`);
