# Aaj Tech website — instructions for Claude

This repo is the website for Ashima Pandey's @aaj__tech news brand, served by GitHub Pages at https://ashima1763.github.io/aajtech/ from `main`.

## Add an article

1. Create `posts/YYYY-MM-DD-<short-slug>.json` (slug: lowercase, hyphens, ≤ 8 words). The file name (without `.json`) becomes the URL `articles/<name>.html`.
2. Run `python3 build.py` (standard library only; never pip install anything).
3. Commit with a plain message (e.g. `Add article: <headline>`) as `git config user.name "Ashima Pandey"` / `git config user.email "117029797+Ashima1763@users.noreply.github.com"`. **No Co-Authored-By, Claude-Session, "Generated with" or any other attribution/trailer lines** — Ashima asked for none.
4. Push: `git -c push.negotiate=true push origin main`. Never force-push or rewrite history.

## Post JSON format

```json
{
  "date": "2026-12-03", "time": "13:05",
  "slot": "1pm | 7pm | midnight", "type": "post | reel",
  "category": "AI News | Startups | Gadgets | Big Tech | Apps | Tech News",
  "emoji": "🛰️",
  "headline": "One sentence, X just did Y, with 1–3 *highlighted* words",
  "sub": "One-line context.",
  "sections": [
    {"heading": "What happened", "paragraphs": ["…"]},
    {"heading": "By the numbers", "points": ["*Key number* and what it means"]},
    {"heading": "Why it matters", "paragraphs": ["…"], "quote": "verbatim ≤ 20 words", "by": "Name, Org (via Outlet)"},
    {"heading": "The catch", "paragraphs": ["…"]}
  ],
  "items": [{"cat": "AI", "emoji": "🤖", "headline": "…", "detail": "…"}],
  "question": "Comment-bait question with a *highlight*",
  "sources": [{"name": "Outlet — headline (date)", "url": "https://…"}],
  "instagram_url": "https://www.instagram.com/p/…/ (optional)"
}
```

- `items` is for `type: "reel"` daily roundups (6 stories); posts use `sections`.
- Write in your own words: 150–350 words per article, facts only from the sources you read, `reportedly` for reports. Quotes must be verbatim and short.
- Never copy article text, photos or logos; the site uses emoji and CSS only.

## Files

- `build.py` — generator. `assets/style.css` — design (white, ink #0A0A14, saffron #FF8A1F). `assets/aajlib.js` — the canvas template library used in the browser for Instagram, LinkedIn and Facebook visuals (keep in sync with the copy in the browser's localStorage `aajlib`).
