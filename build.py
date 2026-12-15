#!/usr/bin/env python3
"""Build the Aaj Tech website from posts/*.json (standard library only).

Each post file describes one news article. Run `python3 build.py` from the repo
root; it writes index.html, articles/<slug>.html, feed.xml and sitemap.xml.
"""
from __future__ import annotations

import html
import json
import re
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = "https://ashima1763.github.io/aajtech/"
INSTAGRAM = "https://www.instagram.com/aaj__tech/"
TITLE = "Aaj Tech"
TAGLINE = "Aaj ki tech news — AI, gadgets & startups, every day."

LOGO = (
    '<a class="logo" href="{root}index.html" aria-label="Aaj Tech home">'
    '<span class="logo-aaj">aaj</span><span class="logo-dot"></span>'
    '<span class="logo-tech">TECH</span></a>'
)


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


def marks(s: str) -> str:
    """Escape text and turn *highlighted words* into <mark> spans."""
    return re.sub(r"\*(.+?)\*", r"<mark>\1</mark>", esc(s))


def plain(s: str) -> str:
    return str(s or "").replace("*", "")


def nice_date(d: str) -> str:
    return datetime.strptime(d, "%Y-%m-%d").strftime("%-d %b %Y")


def reel_label(p: dict) -> str:
    if p.get("type") == "reel":
        return "Tech you'll want to share" if p.get("format") == "launch" else "60-second roundup"
    return p.get("category", "Tech News")


def cover_image(slug: str) -> str:
    for name in ("slide-1.jpg", "cover.jpg"):
        if (ROOT / "media" / slug / name).exists():
            return f"media/{slug}/{name}"
    return ""


def load_posts() -> list[dict]:
    posts = []
    for f in sorted((ROOT / "posts").glob("*.json")):
        p = json.loads(f.read_text(encoding="utf-8"))
        p.setdefault("slug", f.stem)
        p.setdefault("time", "00:00")
        posts.append(p)
    posts.sort(key=lambda p: (p["date"], p["time"]), reverse=True)
    return posts


def page(title: str, desc: str, url: str, body: str, root: str, kind: str = "website", image: str = "") -> str:
    og_img = (f'<meta property="og:image" content="{esc(image)}">\n<meta name="twitter:image" content="{esc(image)}">\n' if image else "")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(url)}">
<meta property="og:type" content="{kind}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:site_name" content="{TITLE}">
<meta name="twitter:card" content="{"summary_large_image" if image else "summary"}">
{og_img}<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="{TITLE}" href="{root}feed.xml">
<link rel="stylesheet" href="{root}assets/style.css">
</head>
<body>
<header class="top"><div class="wrap top-in">{LOGO.format(root=root)}
<nav><a href="{root}index.html">Latest</a><a href="{INSTAGRAM}" rel="noopener">Instagram</a></nav></div></header>
<main class="wrap">{body}</main>
<footer class="foot"><div class="wrap">{LOGO.format(root=root)}
<p>{esc(TAGLINE)}</p>
<p><a href="{INSTAGRAM}" rel="noopener">@aaj__tech on Instagram</a> · <a href="{root}feed.xml">RSS</a></p>
<p class="fine">Every story links to its original sources. Aaj Tech summarises reporting from reputable outlets.</p>
</div></footer>
</body>
</html>
"""


def card(p: dict, root: str, big: bool = False) -> str:
    cls = "card big" if big else "card"
    label = reel_label(p)
    return (
        f'<a class="{cls}" href="{root}articles/{esc(p["slug"])}.html">'
        f'<span class="emoji" aria-hidden="true">{esc(p.get("emoji", "⚡"))}</span>'
        f'<span class="meta"><span class="pill">{esc(label)}</span>'
        f'<time datetime="{esc(p["date"])}">{nice_date(p["date"])}</time></span>'
        f'<span class="h">{marks(p["headline"])}</span>'
        f'<span class="sub">{esc(p.get("sub", ""))}</span></a>'
    )


def build_index(posts: list[dict]) -> str:
    if not posts:
        body = "<p>No stories yet.</p>"
    else:
        lead, rest = posts[0], posts[1:]
        cards = "".join(card(p, "") for p in rest)
        body = (
            '<section class="intro"><h1>Aaj ki <mark>tech news</mark></h1>'
            f"<p>{esc(TAGLINE)} New stories every afternoon and night, plus a "
            "60-second roundup every evening.</p></section>"
            f'<section class="lead">{card(lead, "", big=True)}</section>'
            + (f'<h2 class="sec">More stories</h2><section class="grid">{cards}</section>' if cards else "")
        )
    return page(f"{TITLE} — AI, gadgets & startup news", TAGLINE, SITE, body, "")


def build_article(p: dict, posts: list[dict]) -> str:
    root = "../"
    secs = []
    for s in p.get("sections", []):
        part = f'<h2>{marks(s.get("heading", ""))}</h2>' if s.get("heading") else ""
        part += "".join(f"<p>{marks(x)}</p>" for x in s.get("paragraphs", []))
        if s.get("points"):
            part += "<ul>" + "".join(f"<li>{marks(x)}</li>" for x in s["points"]) + "</ul>"
        if s.get("quote"):
            part += f'<blockquote>“{esc(s["quote"])}”<cite>— {esc(s.get("by", ""))}</cite></blockquote>'
        secs.append(f'<section class="block">{part}</section>')
    if p.get("items"):
        items = "".join(
            f'<li><span class="emoji" aria-hidden="true">{esc(i.get("emoji", "⚡"))}</span>'
            f'<div><span class="pill sm">{esc(i.get("cat", "Tech"))}</span>'
            f'<h3>{marks(i["headline"])}</h3><p>{esc(i.get("detail", ""))}</p></div></li>'
            for i in p["items"]
        )
        secs.append(f'<ol class="roundup">{items}</ol>')
    srcs = "".join(
        f'<li><a href="{esc(s["url"])}" rel="noopener">{esc(s["name"])}</a></li>'
        if s.get("url") else f"<li>{esc(s['name'])}</li>"
        for s in p.get("sources", [])
    )
    ig = p.get("instagram_url") or INSTAGRAM
    others = [q for q in posts if q["slug"] != p["slug"]][:3]
    more = "".join(card(q, root) for q in others)
    label = reel_label(p)
    img = cover_image(p["slug"])
    hero = (f'<img class="heroimg" src="{root}{img}" alt="{esc(plain(p["headline"]))}" width="1080" height="1350">' if img
            else f'<div class="hero" aria-hidden="true"><span>{esc(p.get("emoji", "⚡"))}</span></div>')
    reel = ROOT / "media" / p["slug"] / "reel.mp4"
    if p.get("embed_reel") and reel.exists():
        hero = (f'<video class="heroimg" src="{root}media/{esc(p["slug"])}/reel.mp4" poster="{root}{img}" controls playsinline '
                f'preload="none" width="1080" height="1920" style="max-height:80vh;object-fit:contain;background:#0A0A14"></video>')
    body = f"""<article class="art">
<div class="meta"><span class="pill">{esc(label)}</span><time datetime="{esc(p['date'])}">{nice_date(p['date'])}</time></div>
<h1>{marks(p['headline'])}</h1>
<p class="lede">{esc(p.get('sub', ''))}</p>
{hero}
{''.join(secs)}
<section class="sources"><h2>Sources</h2><ul>{srcs}</ul></section>
<aside class="cta"><p><strong>{marks(p.get('question', 'What do you think?'))}</strong></p>
<p>Tell us in the comments on Instagram, and follow for aaj ki tech news every day.</p>
<a class="btn" href="{esc(ig)}" rel="noopener">See it on @aaj__tech</a></aside>
</article>
{f'<h2 class="sec">More stories</h2><section class="grid">{more}</section>' if more else ''}"""
    desc = plain(p.get("sub") or p["headline"])
    url = f"{SITE}articles/{p['slug']}.html"
    return page(f"{plain(p['headline'])} — {TITLE}", desc, url, body, root, "article", SITE + img if img else "")


def build_feed(posts: list[dict]) -> str:
    items = []
    for p in posts[:30]:
        dt = datetime.strptime(f"{p['date']} {p['time']}", "%Y-%m-%d %H:%M")
        pub = dt.strftime("%a, %d %b %Y %H:%M:00 +0530")
        url = f"{SITE}articles/{p['slug']}.html"
        items.append(
            f"<item><title>{esc(plain(p['headline']))}</title><link>{url}</link>"
            f"<guid>{url}</guid><pubDate>{pub}</pubDate>"
            f"<description>{esc(plain(p.get('sub', '')))}</description></item>"
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>'
        f"<title>{TITLE}</title><link>{SITE}</link><description>{esc(TAGLINE)}</description>"
        + "".join(items) + "</channel></rss>\n"
    )


def build_sitemap(posts: list[dict]) -> str:
    urls = [SITE] + [f"{SITE}articles/{p['slug']}.html" for p in posts]
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join(f"<url><loc>{u}</loc></url>" for u in urls) + "</urlset>\n"
    )


def main() -> None:
    posts = load_posts()
    (ROOT / "articles").mkdir(exist_ok=True)
    for old in (ROOT / "articles").glob("*.html"):
        old.unlink()
    for p in posts:
        (ROOT / "articles" / f"{p['slug']}.html").write_text(build_article(p, posts), encoding="utf-8")
    (ROOT / "index.html").write_text(build_index(posts), encoding="utf-8")
    (ROOT / "feed.xml").write_text(build_feed(posts), encoding="utf-8")
    (ROOT / "sitemap.xml").write_text(build_sitemap(posts), encoding="utf-8")
    print(f"Built {len(posts)} article(s).")


if __name__ == "__main__":
    main()
