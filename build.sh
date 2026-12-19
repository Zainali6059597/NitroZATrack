#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
SRC="$ROOT/.strada-source"
rm -rf "$SRC" "$ROOT/dist"
git init "$SRC"\ngit -C "$SRC" remote add origin https://github.com/Leonxlnx/Strada.git\ngit -C "$SRC" fetch --depth 1 origin 49c6e860c5370dbeac152e8b1a59f57cb88c219a\ngit -C "$SRC" checkout --detach FETCH_HEAD

python3 - "$SRC" <<'PY'
from pathlib import Path
import re, sys
root = Path(sys.argv[1])
p = root / "index.html"
html = p.read_text()
html = html.replace("<title>STRADA — Passo Sera</title>", "<title>Z.A RACING — Private Mountain Drive</title>")
html = html.replace('<meta name="theme-color" content="#131818">', '<meta name="theme-color" content="#090b10">\n  <meta name="description" content="Z.A Racing — a private mountain driving experience.">')
html = html.replace('<canvas id="world" aria-label="Strada driving game"></canvas>', '<canvas id="world" aria-label="Z.A Racing driving game"></canvas>')
html, n = re.subn(r'<div class="brand">.*?</div>', '<div class="brand" role="img" aria-label="Z.A Racing"><span class="za-mark">Z.A</span><span class="za-word">RACING</span></div>', html, count=1, flags=re.S)
if n != 1:
    raise SystemExit("Could not apply Z.A Racing boot identity")
html = html.replace('<p class="routeName">Passo Sera</p>', '<p class="routeName">PRIVATE MOUNTAIN DRIVE</p>')
p.write_text(html)

p = root / "src" / "style.css"
css = p.read_text()
css += """
/* Z.A Racing identity layer */
.brand{display:inline-flex;align-items:baseline;gap:.16em;color:#f7f8fb;font-weight:900;letter-spacing:-.075em;line-height:.82}
.brand svg{display:none}
.za-mark{font-size:clamp(42px,min(5.2vw,9vh),112px);font-style:italic}
.za-word{font-size:clamp(12px,min(1.4vw,2.5vh),30px);letter-spacing:.24em;color:#e9edf5;font-weight:700}
#load .brand{width:auto;min-height:clamp(42px,min(5.2vw,9vh),112px)}
#load .routeName{letter-spacing:.32em;color:#d7dce7}
#load .loadMeter #bar{background:linear-gradient(90deg,#f04452,#42a5ff)}
"""
p.write_text(css)

p = root / "src" / "menu.js"
menu = p.read_text()
menu = menu.replace("lobby:'Private drive'", "lobby:'Z.A Racing'")
p.write_text(menu)
PY

npm --prefix "$SRC" ci --no-audit --no-fund
npm --prefix "$SRC" run build
mkdir -p "$ROOT/dist"
cp -a "$SRC/dist/." "$ROOT/dist/"
for f in LICENSE THREE-LICENSE.txt QR-LICENSE.txt; do
  if [ -f "$SRC/$f" ]; then cp "$SRC/$f" "$ROOT/dist/$f"; fi
done
