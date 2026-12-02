# Aaj Tech

**Aaj ki tech news — AI, gadgets & startups, every day.**

Website for [@aaj__tech](https://www.instagram.com/aaj__tech/) on Instagram: https://ashima1763.github.io/aajtech/

Every Instagram post and daily 60-second roundup also gets an article here, with links to its original sources.

## How it works

- `posts/*.json` — one file per article (see `CLAUDE.md` for the format).
- `build.py` — a dependency-free Python script that turns the posts into `index.html`, `articles/*.html`, `feed.xml` (RSS) and `sitemap.xml`.
- `assets/` — stylesheet, favicon, and `aajlib.js` (the in-browser template library that renders the Instagram carousels, stories and reels).

```bash
python3 build.py
```

The site is served by GitHub Pages from the `main` branch.
