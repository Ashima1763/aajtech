// Aaj Tech "news reel v2" — dark, voice-led format. Pure canvas; draw(ctx, data, t) is deterministic.
// data = {date, scenes:[{start,end,label,src,headline,visual:{...}}], captions:[[t,text],...], end}
(function () {
  const W = 1080, H = 1920;
  const INK = '#0A0A14', SAF = '#FF8A1F', CAP = '#FFD60A', GREY = '#9A9AB0', WHITE = '#FFFFFF';
  const FF = "Inter, 'Noto Color Emoji', sans-serif";
  const F = (w, s) => `${w} ${s}px ${FF}`;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x) => { x = clamp(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, x) => a + (b - a) * x;

  function rr(x, c, y, w, h, r) { x.beginPath(); x.roundRect(c, y, w, h, r); }

  // Rich text: *word* = highlighted. Wraps to maxW. Returns height.
  function rich(x, text, cx, y, maxW, size, opts = {}) {
    const lh = size * (opts.lh || 1.15);
    const toks = [];
    text.split(/(\*[^*]+\*)/).forEach((p) => {
      if (!p) return;
      const hl = p.startsWith('*');
      p.replace(/\*/g, '').split(/(\s+)/).forEach((w) => { if (w) toks.push({ w, hl }); });
    });
    const lines = [[]]; let lw = 0;
    for (const tk of toks) {
      x.font = F(tk.hl ? 900 : (opts.weight || 700), size);
      const tw = x.measureText(tk.w).width;
      if (/^\s+$/.test(tk.w)) { if (lines[lines.length - 1].length) { lines[lines.length - 1].push({ ...tk, tw }); lw += tw; } continue; }
      if (lw + tw > maxW && lines[lines.length - 1].length) {
        const L = lines[lines.length - 1]; while (L.length && /^\s+$/.test(L[L.length - 1].w)) L.pop();
        lines.push([]); lw = 0;
      }
      lines[lines.length - 1].push({ ...tk, tw }); lw += tw;
    }
    lines.forEach((L, i) => {
      while (L.length && /^\s+$/.test(L[L.length - 1].w)) L.pop();
      const total = L.reduce((s, k) => s + k.tw, 0);
      let px = opts.align === 'left' ? cx : cx - total / 2;
      for (const k of L) {
        x.font = F(k.hl ? 900 : (opts.weight || 700), size);
        x.fillStyle = k.hl ? (opts.hl || SAF) : (opts.color || WHITE);
        x.textBaseline = 'alphabetic'; x.textAlign = 'left';
        x.fillText(k.w, px, y + size + i * lh);
        px += k.tw;
      }
    });
    return lines.length * lh;
  }

  function bg(x, t, s) {
    x.fillStyle = INK; x.fillRect(0, 0, W, H);
    // drifting grid
    x.save(); x.globalAlpha = 0.07; x.strokeStyle = WHITE; x.lineWidth = 1;
    const off = (t * 18) % 90;
    for (let gx = -90 + off; gx < W; gx += 90) { x.beginPath(); x.moveTo(gx, 560); x.lineTo(gx, 1420); x.stroke(); }
    for (let gy = 560; gy <= 1420; gy += 90) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
    x.restore();
    // saffron glow behind the visual
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.2);
    const g = x.createRadialGradient(W / 2, 990, 40, W / 2, 990, 620);
    g.addColorStop(0, `rgba(255,138,31,${0.28 * pulse})`); g.addColorStop(1, 'rgba(255,138,31,0)');
    x.fillStyle = g; x.fillRect(0, 380, W, 1240);
    // floating particles
    for (let i = 0; i < 26; i++) {
      const px = (i * 397 + 60) % W, sp = 20 + (i * 13) % 40;
      const py = 1450 - ((t * sp + i * 211) % 900);
      x.globalAlpha = 0.25 + 0.25 * Math.sin(t * 3 + i);
      x.fillStyle = i % 3 ? SAF : WHITE; x.beginPath(); x.arc(px, py, 2 + (i % 3), 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  }

  function card(x, s, lt) {
    // header: logo + name + handle
    const a = ease(lt / 0.35);
    x.save(); x.globalAlpha = 1;
    x.fillStyle = WHITE; x.beginPath(); x.arc(110, 150, 50, 0, 7); x.fill();
    x.fillStyle = INK; x.font = F(900, 34); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('aaj', 103, 146); x.fillStyle = SAF; x.beginPath(); x.arc(135, 156, 6, 0, 7); x.fill();
    x.fillStyle = INK; x.font = F(800, 11); x.fillText('TECH', 110, 176);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = WHITE; x.font = F(800, 40); x.fillText('Aaj Tech', 182, 142);
    x.fillStyle = GREY; x.font = F(500, 32); x.fillText('@aaj__tech · ' + s.date, 182, 186);
    // label chip on the right
    x.font = F(800, 26); const lw = x.measureText(s.label).width + 44;
    x.fillStyle = SAF; rr(x, W - 60 - lw, 118, lw, 54, 27); x.fill();
    x.fillStyle = INK; x.fillText(s.label, W - 60 - lw + 22, 155);
    // headline (slides up)
    x.globalAlpha = a; x.translate(0, (1 - a) * 40);
    rich(x, s.headline, 70, 236, W - 140, 64, { align: 'left', weight: 700, lh: 1.14 });
    x.restore();
  }

  function captions(x, data, t) {
    const C = data.captions; let i = -1;
    for (let k = 0; k < C.length; k++) if (C[k][0] <= t) i = k;
    if (i < 0) return;
    const [st, text] = C[i]; const en = i + 1 < C.length ? C[i + 1][0] : data.end;
    if (t > en) return;
    const p = back((t - st) / 0.16);
    x.save(); x.translate(W / 2, 1590); x.scale(lerp(0.75, 1, p), lerp(0.75, 1, p));
    x.font = F(900, 78); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = 'rgba(0,0,0,0.9)';
    x.strokeText(text, 0, 0); x.fillStyle = CAP; x.fillText(text, 0, 0);
    x.restore();
  }

  function footer(x, data, s, si, t) {
    // segmented progress
    const n = data.scenes.length, gap = 10, sw = (W - 140 - gap * (n - 1)) / n;
    data.scenes.forEach((sc, k) => {
      const f = clamp((t - sc.start) / (sc.end - sc.start));
      x.fillStyle = 'rgba(255,255,255,0.18)'; rr(x, 70 + k * (sw + gap), 1760, sw, 10, 5); x.fill();
      if (f > 0) { x.fillStyle = SAF; rr(x, 70 + k * (sw + gap), 1760, sw * f, 10, 5); x.fill(); }
    });
    if (s.src) { x.fillStyle = GREY; x.font = F(500, 28); x.textAlign = 'center'; x.fillText('Source: ' + s.src, W / 2, 1830); }
    x.textAlign = 'left';
  }

  // ---------- visuals ----------
  const V = {};
  function emoji(x, e, cx, cy, size, lt, delay = 0) {
    const p = back((lt - delay) / 0.45); if (p <= 0) return;
    const bob = Math.sin(lt * 2.4) * 8;
    x.save(); x.translate(cx, cy + bob); x.scale(p, p); x.fillStyle = '#000';
    x.font = `${size}px 'Noto Color Emoji'`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(e, 0, 0); x.restore();
  }
  function bigNum(x, txt, cx, cy, size, color = SAF) {
    x.save(); x.font = F(900, size); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = color; x.shadowBlur = 50; x.fillStyle = color; x.fillText(txt, cx, cy);
    x.shadowBlur = 0; x.fillText(txt, cx, cy); x.restore();
  }
  function chip(x, txt, cx, cy, lt, delay, opts = {}) {
    const p = back((lt - delay) / 0.35); if (p <= 0) return;
    x.save(); x.translate(cx, cy); x.scale(p, p);
    x.font = F(800, opts.size || 40); const w = x.measureText(txt).width + 64, h = (opts.size || 40) * 1.9;
    x.fillStyle = opts.fill || 'rgba(255,255,255,0.08)'; rr(x, -w / 2, -h / 2, w, h, h / 2); x.fill();
    x.strokeStyle = opts.stroke || 'rgba(255,138,31,0.8)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = opts.color || WHITE; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 0, 2);
    x.restore();
  }
  function counterText(v, d) { return d.prefix + (d.dec ? v.toFixed(d.dec) : Math.round(v)) + d.suffix; }

  V.hook = (x, d, lt) => {
    const em = d.emojis; const cols = 3;
    em.forEach((e, i) => {
      const cx = 220 + (i % cols) * 320, cy = 800 + Math.floor(i / cols) * 330;
      const p = back((lt - 0.25 - i * 0.28) / 0.4); if (p <= 0) return;
      x.save(); x.translate(cx, cy); x.scale(p, p);
      x.fillStyle = 'rgba(255,255,255,0.07)'; rr(x, -130, -130, 260, 260, 48); x.fill();
      x.strokeStyle = 'rgba(255,138,31,0.6)'; x.lineWidth = 3; x.stroke();
      x.fillStyle = '#000'; x.font = "130px 'Noto Color Emoji'"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 0, 6);
      x.fillStyle = SAF; x.font = F(900, 30); x.fillText('0' + (i + 1), 0, -100 + 0); x.restore();
    });
    const tt = Math.max(0, 60 - Math.floor(lt * 12));
    x.globalAlpha = 0.9; bigNum(x, '60s', W / 2, 1400, 120); x.globalAlpha = 1;
  };

  V.counter = (x, d, lt) => {
    emoji(x, d.emoji, W / 2, 760, 190, lt);
    const p = ease((lt - 0.3) / 1.6);
    if (d.phase2 && lt > d.phase2.at) {
      const q = lt - d.phase2.at;
      bigNum(x, counterText(d.to, d), W / 2, 1000, 150);
      d.phase2.chips.forEach((c, i) => chip(x, c, W / 2, 1180 + i * 120, q, 0.1 + i * 0.35, { size: 38 }));
      return;
    }
    const sc = 1 + 0.04 * Math.sin(lt * 6) * (p >= 1 ? 1 : 0);
    x.save(); x.translate(W / 2, 1010); x.scale(sc, sc); bigNum(x, counterText(lerp(d.from || 0, d.to, p), d), 0, 0, 190); x.restore();
    (d.chips || []).forEach((c, i) => chip(x, c, W / 2, 1220 + i * 120, lt, 1.2 + i * 0.4, { size: 38 }));
  };

  V.funding = (x, d, lt) => {
    // two-bar comparison (heights proportional to real values) + counter
    const yb = 1330, hmax = 520;
    d.bars.forEach((b, i) => {
      const p = ease((lt - 0.4 - i * 0.9) / 1.2); const cx = 340 + i * 400, h = hmax * (b.v / d.max) * p;
      x.fillStyle = 'rgba(255,255,255,0.08)'; rr(x, cx - 110, yb - hmax, 220, hmax, 24); x.fill();
      if (p > 0) {
        x.save(); x.fillStyle = i ? SAF : '#5A5A70'; if (i) { x.shadowColor = SAF; x.shadowBlur = 40; }
        rr(x, cx - 110, yb - h, 220, h, 24); x.fill(); x.restore();
        x.fillStyle = WHITE; x.font = F(900, 46); x.textAlign = 'center'; x.fillText(b.val, cx, yb - h - 24);
      }
      x.fillStyle = GREY; x.font = F(800, 36); x.textAlign = 'center'; x.fillText(b.label, cx, yb + 56);
    });
    chip(x, d.badge, 540, 760, lt, d.badgeAt, { size: 50, fill: SAF, color: INK, stroke: SAF });
    (d.chips || []).forEach((c, i) => chip(x, c, W / 2, 1460, lt, d.chipAt + i * 0.4, { size: 36 }));
  };

  V.search = (x, d, lt) => {
    const q = d.query; const n = Math.floor(clamp((lt - 0.4) / 2) * q.length);
    const morph = ease((lt - d.morphAt) / 0.6);
    // search bar
    x.save(); x.translate(W / 2, lerp(820, 700, morph));
    x.fillStyle = WHITE; rr(x, -420, -70, 840, 140, 70); x.fill();
    x.fillStyle = '#000'; x.font = "56px 'Noto Color Emoji'"; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('🔎', -380, 4);
    x.fillStyle = INK; x.font = F(600, 44); x.fillText(q.slice(0, n) + ((lt * 2) % 1 < 0.5 ? '|' : ''), -300, 4);
    x.restore();
    if (morph > 0) {
      x.save(); x.globalAlpha = morph; x.translate(0, (1 - morph) * 60);
      x.fillStyle = 'rgba(255,255,255,0.06)'; rr(x, 120, 830, 840, 560, 40); x.fill();
      x.strokeStyle = SAF; x.lineWidth = 4; x.stroke();
      emoji(x, '🤖', 230, 930, 100, lt - d.morphAt);
      x.fillStyle = WHITE; x.font = F(900, 48); x.textAlign = 'left'; x.fillText('Your AI agent', 300, 948);
      d.ticks.forEach((tk, i) => {
        const p = back((lt - d.morphAt - 0.5 - i * 0.5) / 0.35); if (p <= 0) return;
        x.save(); x.translate(180, 1080 + i * 100); x.scale(p, p);
        x.fillStyle = SAF; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill();
        x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.moveTo(-11, 1); x.lineTo(-3, 10); x.lineTo(12, -9); x.stroke();
        x.fillStyle = WHITE; x.font = F(700, 42); x.textBaseline = 'middle'; x.fillText(tk, 52, 2); x.restore();
      });
      x.restore();
    }
    chip(x, d.badge, W / 2, 1460, lt, 1.0, { size: 32, color: CAP, stroke: 'rgba(255,214,10,0.7)' });
  };

  V.bars = (x, d, lt) => {
    if (lt < d.introUntil) {
      emoji(x, '🤖', W / 2, 820, 220, lt);
      chip(x, d.intro, W / 2, 1120, lt, 0.8, { size: 38 });
      chip(x, d.intro2, W / 2, 1240, lt, 1.6, { size: 38 });
      return;
    }
    x.fillStyle = GREY; x.font = F(800, 34); x.textAlign = 'center'; x.fillText(d.title, W / 2, 680);
    const max = 100;
    d.rows.forEach((r, i) => {
      const y = 760 + i * 165; const p = ease((lt - r[3]) / 1.0);
      x.globalAlpha = clamp((lt - r[3]) / 0.25);
      x.fillStyle = WHITE; x.font = F(800, 38); x.textAlign = 'left'; x.fillText(r[0], 110, y);
      x.fillStyle = 'rgba(255,255,255,0.1)'; rr(x, 110, y + 22, 860, 62, 31); x.fill();
      const w = Math.max(62, 860 * (r[1] / max) * p);
      x.save(); x.fillStyle = r[2]; x.shadowColor = r[2]; x.shadowBlur = 30;
      if (p > 0) { rr(x, 110, y + 22, w, 62, 31); x.fill(); } x.restore();
      if (p > 0) { x.fillStyle = r[2]; x.font = F(900, 44); x.textAlign = 'right'; x.fillText((r[1] * p).toFixed(1) + '%', 970, y); }
      x.globalAlpha = 1;
    });
  };

  V.sign = (x, d, lt) => {
    // phone with camera view + typed text
    x.save(); x.translate(W / 2, 1010);
    x.fillStyle = '#1C1C2A'; rr(x, -250, -400, 500, 800, 60); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#2A2A3E'; rr(x, -215, -350, 430, 380, 30); x.fill();
    const hands = d.hands; const hi = Math.floor(lt / 0.9) % hands.length;
    x.restore();
    emoji(x, hands[hi], W / 2, 830, 200, (lt % 0.9) + 1, 0);
    x.save(); x.translate(W / 2, 1010);
    x.fillStyle = 'rgba(255,214,10,0.9)'; x.font = F(800, 24); x.textAlign = 'left'; x.fillText('● CAMERA', -195, -315);
    // text bubble
    const msg = d.text; const n = Math.floor(clamp((lt - 0.8) / 3) * msg.length);
    x.fillStyle = WHITE; rr(x, -215, 60, 430, 120, 26); x.fill();
    x.fillStyle = INK; x.font = F(700, 40); x.fillText(msg.slice(0, n) + ((lt * 2) % 1 < 0.5 ? '|' : ''), -190, 132);
    // keyboard keys
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
      x.fillStyle = 'rgba(255,255,255,0.12)'; rr(x, -205 + c * 52, 220 + r * 52, 42, 42, 8); x.fill();
    }
    x.restore();
    chip(x, d.badge, W / 2, 1480, lt, 1.2, { size: 34 });
  };

  V.specs = (x, d, lt) => {
    emoji(x, d.emoji, W / 2 + 230, 760, 150, lt, 0.2);
    const p = back((lt - 0.1) / 0.5);
    x.save(); x.translate(W / 2 - 90, 800); x.scale(p, p);
    x.font = F(900, 300); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = SAF; x.shadowColor = SAF; x.shadowBlur = 40; x.strokeText(d.big, 0, 0);
    x.shadowBlur = 0; x.fillStyle = INK; x.fillText(d.big, 0, 0); x.strokeText(d.big, 0, 0);
    x.restore();
    d.chips.forEach((c, i) => chip(x, c, W / 2, 1060 + i * 115, lt, d.chipAt[i] || 1 + i * 0.5, { size: 40 }));
  };

  // money/compute moving from one box to another: {from:{emoji,label}, to:{emoji,label}, tags:[...], badge, badgeAt}
  V.shift = (x, d, lt) => {
    const nt = (d.tags || []).length;
    (d.tags || []).forEach((c, i) => chip(x, c, W / 2 + (i - (nt - 1) / 2) * 310, 720, lt, 0.2 + i * 0.3, { size: 34 }));
    const boxes = [[260, d.from], [820, d.to]];
    boxes.forEach(([cx, b], i) => {
      const p = back((lt - 0.4 - i * 0.5) / 0.45); if (p <= 0) return;
      x.save(); x.translate(cx, 1000); x.scale(p, p);
      x.fillStyle = i ? 'rgba(255,138,31,0.18)' : 'rgba(255,255,255,0.07)'; rr(x, -190, -190, 380, 380, 50); x.fill();
      x.strokeStyle = i ? SAF : 'rgba(255,255,255,0.35)'; x.lineWidth = 4; x.stroke();
      x.fillStyle = '#000'; x.font = "130px 'Noto Color Emoji'"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.emoji, 0, -40);
      x.fillStyle = WHITE; x.font = F(900, 40); x.fillText(b.label, 0, 110);
      x.restore();
    });
    // flowing coins
    if (lt > 1.4) for (let k = 0; k < 6; k++) {
      const f = ((lt - 1.4) * 0.6 + k / 6) % 1;
      const px = lerp(470, 610, f), py = 1000 + Math.sin(f * Math.PI) * -60;
      x.globalAlpha = Math.sin(f * Math.PI);
      x.fillStyle = '#000'; x.font = "54px 'Noto Color Emoji'"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('💵', px, py);
      x.globalAlpha = 1;
    }
    chip(x, d.badge, W / 2, 1330, lt, d.badgeAt || 2.5, { size: 34, color: CAP, stroke: 'rgba(255,214,10,0.7)' });
  };

  // smartwatch listening + summary lines: {title, lines:[...], badge}
  V.watch = (x, d, lt) => {
    x.save(); x.translate(W / 2, 1000);
    x.fillStyle = '#2A2A3E'; rr(x, -130, -420, 260, 140, 30); x.fill(); rr(x, -130, 280, 260, 140, 30); x.fill();
    x.fillStyle = '#1C1C2A'; rr(x, -230, -300, 460, 600, 110); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 8; x.stroke();
    x.fillStyle = '#000'; rr(x, -195, -265, 390, 530, 85); x.fill();
    x.fillStyle = SAF; x.font = F(900, 30); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.title, 0, -205);
    // waveform
    for (let i = 0; i < 13; i++) {
      const h = 20 + 70 * Math.abs(Math.sin(lt * 5 + i * 0.9)) * (0.5 + 0.5 * Math.sin(i * 1.7 + lt));
      x.fillStyle = i % 2 ? CAP : SAF; rr(x, -150 + i * 24, -110 - h / 2, 14, h, 7); x.fill();
    }
    d.lines.forEach((ln, i) => {
      const p = clamp((lt - 1.2 - i * 0.9) / 0.6); if (p <= 0) return;
      x.globalAlpha = p; x.fillStyle = WHITE; x.font = F(700, 30); x.textAlign = 'left';
      const s = ln.slice(0, Math.ceil(ln.length * p)); x.fillText('• ' + s, -165, 0 + i * 62);
    });
    x.globalAlpha = 1; x.restore();
    emoji(x, '🗣️', 170, 760, 110, lt, 0.6); emoji(x, '💬', 910, 820, 100, lt, 0.9);
    chip(x, d.badge, W / 2, 1480, lt, d.badgeAt || 3, { size: 34, color: CAP, stroke: 'rgba(255,214,10,0.7)' });
  };

  // leadership handover: {emoji, out:{name,sub}, in:{name,sub}, badge}
  V.handover = (x, d, lt) => {
    emoji(x, d.emoji, W / 2, 700, 150, lt);
    const cardAt = (y, c, delay, hl) => {
      const p = back((lt - delay) / 0.45); if (p <= 0) return;
      x.save(); x.translate(W / 2, y); x.scale(p, p);
      x.fillStyle = hl ? SAF : 'rgba(255,255,255,0.08)'; rr(x, -400, -85, 800, 170, 40); x.fill();
      if (!hl) { x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 3; x.stroke(); }
      x.fillStyle = hl ? INK : WHITE; x.font = F(900, 52); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.name, 0, -22);
      x.fillStyle = hl ? INK : GREY; x.font = F(700, 32); x.fillText(c.sub, 0, 38);
      x.restore();
    };
    cardAt(920, d.out, 0.4, false);
    const a = ease((lt - 1.2) / 0.5);
    if (a > 0) { x.globalAlpha = a; x.fillStyle = SAF; x.font = F(900, 90); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('↓', W / 2, 1060 + Math.sin(lt * 4) * 8); x.globalAlpha = 1; }
    cardAt(1200, d.in, 1.6, true);
    chip(x, d.badge, W / 2, 1420, lt, d.badgeAt || 3, { size: 34 });
  };

  V.outro = (x, d, lt) => {
    emoji(x, '💬', W / 2, 820, 220, lt);
    const p = back((lt - 1.6) / 0.4);
    if (p > 0) {
      x.save(); x.translate(W / 2, 1150); x.scale(p, p);
      x.fillStyle = SAF; rr(x, -330, -75, 660, 150, 75); x.fill();
      x.fillStyle = INK; x.font = F(900, 56); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Follow @aaj__tech', 0, 4);
      x.restore();
    }
    x.fillStyle = GREY; x.font = F(700, 38); x.textAlign = 'center'; x.globalAlpha = ease((lt - 2.2) / 0.5);
    x.fillText('Aaj ki tech news, every day ⚡', W / 2, 1300); x.globalAlpha = 1;
  };

  function draw(x, data, t) {
    let si = 0; data.scenes.forEach((s, i) => { if (t >= s.start) si = i; });
    const s = data.scenes[si]; const lt = t - s.start;
    bg(x, t, s);
    // gentle push-in on the visual area
    const z = 1 + 0.03 * clamp(lt / (s.end - s.start));
    x.save(); x.translate(W / 2, 1000); x.scale(z, z); x.translate(-W / 2, -1000);
    V[s.visual.type](x, s.visual, lt);
    x.restore();
    card(x, { ...s, date: data.date }, lt);
    captions(x, data, t);
    footer(x, data, s, si, t);
    // whip flash on scene change
    if (si > 0 && lt < 0.18) { x.fillStyle = `rgba(255,255,255,${0.55 * (1 - lt / 0.18)})`; x.fillRect(0, 0, W, H); }
  }
  return { draw, W, H };
})
