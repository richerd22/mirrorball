# The Mirror Ball - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    MIRRORBALL_REPORT=src/content MIRRORBALL_OUT=. STRICT=1 python3 src/build.py
    MIRRORBALL_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-balls.json`, `*-sizes.json`) become /balls/ and /sizes/, each also published as JSON.
The hub's room - ball, lamp and wall - lives in `app.js` and `style.css` (`.mb`). Each spot is the tile's square blurred by the lamp's picture, placed by real reflection geometry.
