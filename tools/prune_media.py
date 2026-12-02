#!/usr/bin/env python3
"""Keep the repo small: delete media older than 7 days except each post's cover image.

Covers (slide-1.jpg / cover.jpg) stay forever because article pages use them.
"""
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEEP = {"slide-1.jpg", "cover.jpg"}
cutoff = date.today() - timedelta(days=7)
removed = 0
for d in (ROOT / "media").glob("*"):
    try:
        day = date.fromisoformat(d.name[:10])
    except ValueError:
        continue
    if day < cutoff:
        for f in d.iterdir():
            if f.name not in KEEP:
                f.unlink()
                removed += 1
print(f"Pruned {removed} old media file(s).")
