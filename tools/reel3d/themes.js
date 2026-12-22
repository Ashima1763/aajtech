// Aaj Tech reel3d themes (Ashima, 22 Dec 2026: "don't make all reels look the same").
// Every reel picks ONE theme (data.theme). Pick it with `node pick-theme.mjs` so it differs from the last reels.
// A theme sets: 3D colours (bg/fog, accents c1/c2/c3 as hex numbers + a1/a2 CSS strings + r1/r2 "r,g,b"),
// floor ('mirror' | 'grid' | 'none'), particles ('dust' | 'stars' | 'bokeh' | 'streaks'),
// background decor ('none' | 'rings' | 'rays' | 'aurora' | 'planet' | 'skyline'),
// cut transitions (cycled scene by scene: 'whip' | 'zoom' | 'glitch' | 'wipe' | 'iris' | 'flash'),
// caption style ('pop' | 'box' | 'karaoke' | 'word'), camera sway, bloom/exposure and the overlay (header/caption) colours.
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const rgb = (n) => `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
function T(o) {
  return {
    ...o,
    a1: hex(o.c1), a2: hex(o.c2), r1: rgb(o.c1), r2: rgb(o.c2), bgCss: hex(o.bg),
    ui: { text: '#FFFFFF', sub: '#9A9AB0', capColor: hex(o.c2), capStroke: '#000000', chipBg: hex(o.c1), chipFg: hex(o.bg), bar: hex(o.c1), em: hex(o.c1), ...(o.ui || {}) },
  };
}

export const THEMES = {
  // the original look: ink night, saffron + yellow, mirror floor, warm dust
  'saffron-night': T({ bg: 0x0a0a14, fog: 0.055, c1: 0xff8a1f, c2: 0xffd60a, c3: 0x4c7dff, hemi: [0x8090ff, 0x100808],
    floor: 'mirror', particles: 'dust', pcolor: 0xffc07a, decor: 'none', transitions: ['whip', 'flash', 'zoom'], caption: 'pop', sway: 0.0, bloom: 0.55, exposure: 1.05 }),
  // synthwave: purple night, magenta + cyan, glowing grid floor scrolling towards camera, light streaks, big turning rings
  'neon-grid': T({ bg: 0x0b0620, fog: 0.05, c1: 0xff2e88, c2: 0x22d3ee, c3: 0x7c3aed, hemi: [0x9a6bff, 0x14041a],
    floor: 'grid', particles: 'streaks', pcolor: 0x22d3ee, decor: 'rings', transitions: ['glitch', 'zoom', 'glitch', 'wipe'], caption: 'box', sway: 0.012, bloom: 0.75, exposure: 1.05,
    ui: { capColor: '#FFFFFF', capBox: '#FF2E88', chipFg: '#FFFFFF', em: '#22D3EE', bar: '#22D3EE' } }),
  // aurora: deep teal sea-night, mint + violet, no floor, soft bokeh, waving aurora ribbons behind
  'aurora': T({ bg: 0x03141c, fog: 0.045, c1: 0x00e5c0, c2: 0xa78bfa, c3: 0x22d3ee, hemi: [0x66ffe0, 0x020a10],
    floor: 'none', particles: 'bokeh', pcolor: 0x9ff7e6, decor: 'aurora', transitions: ['zoom', 'iris', 'wipe'], caption: 'karaoke', sway: 0.01, bloom: 0.6, exposure: 1.1,
    ui: { capColor: '#FFFFFF', capHi: '#00E5C0', chipFg: '#03141C' } }),
  // sunset: wine-dark to coral, coral + amber, mirror floor, warm bokeh, sweeping god-rays
  'sunset': T({ bg: 0x1a0710, fog: 0.05, c1: 0xff5e5b, c2: 0xffb627, c3: 0xff2e88, hemi: [0xffa070, 0x1a0505],
    floor: 'mirror', particles: 'bokeh', pcolor: 0xffc58a, decor: 'rays', transitions: ['wipe', 'flash', 'whip'], caption: 'word', sway: 0.008, bloom: 0.6, exposure: 1.05,
    ui: { capColor: '#FFB627', em: '#FFB627', bar: '#FFB627' } }),
  // deep space: near-black, electric blue + ice white, no floor, star field, a huge glowing planet behind
  'deep-space': T({ bg: 0x02030a, fog: 0.03, c1: 0x5b8cff, c2: 0x8fb4ff, c3: 0xa855f7, hemi: [0x6080ff, 0x000000],
    floor: 'none', particles: 'stars', pcolor: 0xdfe6ff, decor: 'planet', transitions: ['iris', 'zoom', 'flash'], caption: 'karaoke', sway: 0.006, bloom: 0.7, exposure: 1.1,
    ui: { capColor: '#FFFFFF', capHi: '#5B8CFF', chipFg: '#FFFFFF', em: '#5B8CFF', bar: '#5B8CFF' } }),
  // city lights: midnight blue, lime + orange, grid floor, dust, a lit city skyline far behind
  'city-lights': T({ bg: 0x070b1a, fog: 0.04, c1: 0xb6f400, c2: 0xff8a1f, c3: 0x3b82f6, hemi: [0x7090ff, 0x05050a],
    floor: 'mirror', particles: 'dust', pcolor: 0xfff1b0, decor: 'skyline', transitions: ['whip', 'wipe', 'glitch'], caption: 'box', sway: 0.01, bloom: 0.55, exposure: 1.05,
    ui: { capColor: '#0A0A14', capBox: '#B6F400', capStroke: 'none', em: '#B6F400', bar: '#B6F400', chipFg: '#0A0A14' } }),
};
export const THEME_NAMES = Object.keys(THEMES);
