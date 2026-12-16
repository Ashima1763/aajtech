# reel3d — Aaj Tech 3D reel kit

Deterministic Three.js renderer for the 7 PM "Tech you'll want to share" reels.

- `index.html` — page: WebGL canvas (ACES, UnrealBloom, fog) + HTML overlays (header card, yellow captions, progress bar, source line, "Illustration" tag, whip flash). Exposes `setup(data)` and `renderAt(t)`.
- `scenes.js` — scene types: `phone` (generic app screens `agent` / `update` / `chat` drawn on a canvas texture; an `agent` task with a 4th item `"wait"` shows as pending), `laptop` (generic laptop, screen shows an AI agent filling a web form: opts `title, fields, panel, steps, tags, tagY`), `signal` (target shapes `box, calendar, mail, shop, phoneCall, bowl, plane, ticket`; `stagger` lifts labels so they don't overlap), `timeline`, `globe`, `chip`, `counter`, `outro`. Each has a slow camera move; product models are illustrations (no logos).
- `render-reel3d.mjs` — `npm i` here once (three), then:
  - stills: `node render-reel3d.mjs data.json out --stills 2,14,30`
  - frames: `node render-reel3d.mjs data.json out --frames --workers 2` → `out/frames/f_%05d.jpg` (resumable)
- `reel3d-data-example.json` — data format (scenes with start/end/label/src/type/opts, captions `[t, text]`, end, renderScale).
- Typeface: `helvetiker_bold.typeface.json` (three.js examples, see FONT-LICENSE).

Timing on the cloud box (2 CPUs, SwiftShader): ~0.5 s/still, ~8 min for 64 s at 30 fps with 2 workers, renderScale 0.6667.
Fit for 9:16: horizontal field of view is narrow, so keep props within about ±1 unit of centre at 6–8 units distance.
