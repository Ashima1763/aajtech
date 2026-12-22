# reel3d — Aaj Tech 3D reel kit

Deterministic Three.js renderer for the 7 PM "Tech you'll want to share" reels.

- `index.html` — page: WebGL canvas (ACES, UnrealBloom, fog) + HTML overlays (header card, yellow captions, progress bar, source line, "Illustration" tag, whip flash). Exposes `setup(data)` and `renderAt(t)`.
- `scenes.js` — scene types: `phone` (generic app screens `agent` / `update` / `chat` / `widgets` / `voice` (AI voice-mode orb, language pill, transcript bubbles; `speak:[[t0,t1]]` makes the orb talk) / `translate` (one shared phone, two languages; `flipTop` turns the top half upside-down) / `otp` (sign-in page asking for a 6-digit code; an AI-assistant card finds it in email, waits for the OK, fills it: opts `top, title, code, findAt, okAt, fillAt, doneAt`) drawn on a canvas texture; `tagY` moves the phone's floating tags up or down so they don't cover the screen title; an `agent` task with a 4th item `"wait"` shows as pending), `laptop` (generic laptop, screen shows an AI agent filling a web form: opts `title, fields, panel, steps, tags, tagY`), `signal` (target shapes `box, calendar, mail, shop, phoneCall, bowl, plane, ticket`; `stagger` lifts labels so they don't overlap), `timeline`, `globe`, `chip`, `counter`, `langs` (glowing studio mic + sound rings; native-script language chips slide in: opts `chips, chipAt, center, centerAt`), `watch` (generic smartwatch with an AI-agent screen: opts `title, time, msgs, buttons, callAt`), `outro`. Each has a slow camera move; product models are illustrations (no logos).
- **Themes (22 Dec 2026)** — `themes.js`: `saffron-night`, `neon-grid`, `aurora`, `sunset`, `deep-space`, `city-lights`. Set `"theme"` in the data (default `saffron-night`); `node pick-theme.mjs` prints the theme used longest ago in `media/`. A theme sets colours, floor (`mirror`/`grid`/`none`), particles (`dust`/`stars`/`bokeh`/`streaks`), moving decor (`rings`/`rays`/`aurora`/`planet`/`skyline`), cut transitions (`whip`/`zoom`/`glitch`/`wipe`/`iris`/`flash`, cycled; per scene `"transition"`), caption style (`pop`/`box`/`karaoke`/`word`; override `"captionStyle"`), camera sway and overlay colours. Headline words, label chip and captions animate automatically.
- `mix.py` — final audio mix (voice 1.0, music 0.32 ducked + speech-band dip, whooshes 0.6, loudnorm): `python3 mix.py data.json vo.mp3 visual-noaudio.mp4 visual.mp4 [--music-only]`.
- `render-reel3d.mjs` — `npm i` here once (three), then:
  - stills: `node render-reel3d.mjs data.json out --stills 2,14,30`
  - frames: `node render-reel3d.mjs data.json out --frames --workers 2` → `out/frames/f_%05d.jpg` (resumable)
- `reel3d-data-example.json` — data format (scenes with start/end/label/src/type/opts, captions `[t, text]`, end, renderScale).
- Typeface: `helvetiker_bold.typeface.json` (three.js examples, see FONT-LICENSE).
- Canvas fonts: `fonts/` holds Noto Sans Tamil, Telugu, Kannada, Devanagari and Arabic (bold, OFL, see fonts/OFL-LICENSE) so screens and chips can show Indian-language and Urdu text; the cloud box has no Indic system fonts.

Timing on the cloud box (2 CPUs, SwiftShader): ~0.5 s/still, ~8 min for 64 s at 30 fps with 2 workers, renderScale 0.6667.
Fit for 9:16: horizontal field of view is narrow, so keep props within about ±1 unit of centre at 6–8 units distance.
