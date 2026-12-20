#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
npm install --no-audit --no-fund
rm -rf "$ROOT/dist"

# Keep the original Z.A prototype build and its focused validation.
test -s "$ROOT/src/strada-fidelity.js"
test -s "$ROOT/STRADA-LICENSE.txt"
node --check "$ROOT/src/za-drive.js"
node --check "$ROOT/src/strada-compat.js"
node --check "$ROOT/src/strada-streaming.js"
node "$ROOT/scripts/validate-drive.mjs" "$ROOT/src/za-drive.js"

CAR_DIR="$ROOT/public/assets/cars"
mkdir -p "$CAR_DIR"
curl -fL --retry 3 "https://models.vinish.dev/realistic-cars/rear-engine-sports-coupe.glb" -o "$CAR_DIR/rear-engine-sports-coupe.glb"
curl -fL --retry 3 "https://models.vinish.dev/realistic-cars/mid-engine-supercar.glb" -o "$CAR_DIR/mid-engine-supercar.glb"
curl -fL --retry 3 "https://vinish-models.pages.dev/sports-cars/hypercar.glb" -o "$CAR_DIR/hypercar.glb"
curl -fL --retry 3 "https://vinish-models.pages.dev/sports-cars/track-day-coupe.glb" -o "$CAR_DIR/track-day-coupe.glb"
curl -fL --retry 3 "https://models.vinish.dev/realistic-cars/boxy-off-roader.glb" -o "$CAR_DIR/boxy-off-roader.glb"
curl -fL --retry 3 "https://models.vinish.dev/realistic-cars/grand-tourer.glb" -o "$CAR_DIR/grand-tourer.glb"
curl -fL --retry 3 "https://vinish-models.pages.dev/offroad-4x4s/ranger-4x4.glb" -o "$CAR_DIR/ranger-4x4.glb"
python3 - "$CAR_DIR" <<'PY'
from pathlib import Path
import sys
root=Path(sys.argv[1]); assets=sorted(root.glob('*.glb'))
if len(assets)!=7: raise SystemExit(f'Expected seven GLB assets, found {len(assets)}')
for asset in assets:
 data=asset.read_bytes()[:12]
 if len(data)<12 or data[:4]!=b'glTF': raise SystemExit(f'Invalid GLB header: {asset.name}')
 if asset.stat().st_size<1024: raise SystemExit(f'GLB asset unexpectedly small: {asset.name}')
 print(f'GLB preflight PASS: {asset.name} ({asset.stat().st_size} bytes)')
PY
cat > "$CAR_DIR/CREDITS.txt" <<'EOF'
Vehicle models by vinish.dev — https://vinish.dev/free-3d-models/
Licensed under Creative Commons Attribution 4.0 (CC BY 4.0).
Included models: Rear-Engine Sports Coupe, Mid-Engine Supercar, Hypercar,
Track Day Coupe, Boxy Off-Roader, Grand Tourer, Ranger 4x4.
Original unbranded designs, not replicas of named manufacturers.
EOF

# Build the Z.A landing page and prototype before adding STRADA under /strada.
npx vite build --base=./

# Build the actual STRADA game from its pinned MIT-licensed upstream source.
# Fetch only this exact revision so later upstream changes cannot silently alter ZA Racing.
STRADA_COMMIT="49c6e860c5370dbeac152e8b1a59f57cb88c219a"
STRADA_DIR="$(mktemp -d)"
trap 'rm -rf "$STRADA_DIR"' EXIT
git -C "$STRADA_DIR" init -q
git -C "$STRADA_DIR" remote add origin https://github.com/Leonxlnx/Strada.git
git -C "$STRADA_DIR" fetch --depth 1 origin "$STRADA_COMMIT"
git -C "$STRADA_DIR" checkout --detach -q FETCH_HEAD

# Apply Z.A Racing's own identity to the original STRADA game shell.
# The driving engine, simulation, renderer, traffic, weather and audio remain upstream.
mkdir -p "$STRADA_DIR/public"
cat > "$STRADA_DIR/public/za-racing-hero.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#07101b"/><stop offset=".58" stop-color="#172c40"/><stop offset="1" stop-color="#090d14"/></linearGradient>
 <linearGradient id="road" x2="0" y2="1"><stop stop-color="#313d4b"/><stop offset="1" stop-color="#080b11"/></linearGradient>
 <linearGradient id="car" x2="0" y2="1"><stop stop-color="#c9d4df"/><stop offset=".48" stop-color="#586a7d"/><stop offset="1" stop-color="#141b25"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#ef3448" stop-opacity=".55"/><stop offset="1" stop-color="#ef3448" stop-opacity="0"/></radialGradient>
 <filter id="blur"><feGaussianBlur stdDeviation="35"/></filter>
</defs>
<rect width="1920" height="1080" fill="url(#sky)"/>
<circle cx="1480" cy="260" r="330" fill="url(#glow)" filter="url(#blur)"/>
<path d="M0 570 210 340 360 490 560 255 790 510 1020 300 1240 520 1450 270 1700 500 1920 310V1080H0Z" fill="#101d2a"/>
<path d="M0 650 260 470 440 620 700 390 940 650 1170 425 1420 660 1660 430 1920 650V1080H0Z" fill="#172838"/>
<path d="M0 770 400 650 700 725 1010 590 1310 710 1610 600 1920 740V1080H0Z" fill="#0c151f"/>
<path d="M640 1080 850 680 1060 680 1310 1080Z" fill="url(#road)"/>
<path d="M956 1080 950 685 962 685 1010 1080Z" fill="#dce5ef" opacity=".45"/>
<path d="M685 1080 875 700 887 700 750 1080Z" fill="#ef3448" opacity=".7"/>
<path d="M1285 1080 1040 700 1052 700 1365 1080Z" fill="#ef3448" opacity=".7"/>
<g transform="translate(950 760)">
 <ellipse cx="0" cy="210" rx="340" ry="58" fill="#02050a" opacity=".8"/>
 <path d="M-315 115  -270 45 -165 10 -80 -70 135 -72 230 -10 300 28 330 115 305 165 -300 165Z" fill="url(#car)" stroke="#d6e0e9" stroke-opacity=".7" stroke-width="5"/>
 <path d="M-165 10 -75 -65 122 -65 225 -5Z" fill="#101d2b" stroke="#9aaabd" stroke-width="4"/>
 <path d="M-65 -57 -10 -57 -10 2 -125 2Z" fill="#21394d"/>
 <path d="M10 -57 116 -57 191 2 10 2Z" fill="#1b3145"/>
 <path d="M-300 105 300 105 315 145 -305 145Z" fill="#0a0e15"/>
 <path d="M-300 105 -220 90 -185 105 -285 125Z" fill="#ef3448"/>
 <path d="M215 90 300 105 285 125 190 105Z" fill="#ef3448"/>
 <path d="M-250 150h500" stroke="#a9b8c7" stroke-opacity=".55" stroke-width="5"/>
 <rect x="-210" y="128" width="85" height="14" rx="7" fill="#dce8f5"/>
 <rect x="125" y="128" width="85" height="14" rx="7" fill="#dce8f5"/>
 <circle cx="-210" cy="160" r="35" fill="#080b10"/><circle cx="215" cy="160" r="35" fill="#080b10"/>
</g>
<text x="105" y="150" fill="#f4f7fb" font-family="Arial,sans-serif" font-size="38" font-weight="900" letter-spacing="8">Z.A RACING</text>
<text x="108" y="195" fill="#ef5361" font-family="Arial,sans-serif" font-size="18" font-weight="700" letter-spacing="7">NIGHT RUN / ALPINE SERIES</text>
<path d="M108 220h370" stroke="#ef3448" stroke-width="3"/>
<text x="108" y="970" fill="#c8d2df" font-family="Arial,sans-serif" font-size="20" letter-spacing="5">ENGINEERED FOR THE DRIVE</text>
</svg>
SVG
python3 - "$STRADA_DIR" <<'PY'
from pathlib import Path
import re, sys
root=Path(sys.argv[1])
p=root/'index.html'
s=p.read_text()
s=s.replace('<title>STRADA — Passo Sera</title>','<title>Z.A RACING — Alpine Night Run</title>')
s=s.replace('<meta name="theme-color" content="#131818">','<meta name="theme-color" content="#080b10">')
s=s.replace('src="/plates/2.webp"','src="./za-racing-hero.svg"')
s=re.sub(r'<div class="brand"><svg[\s\S]*?</svg></div>',
         '<div class="brand"><span class="za-wordmark">Z.A <i>RACING</i></span></div>',s,count=1)
s=s.replace('Passo Sera','ALPINE NIGHT RUN')
s=s.replace('Starting grid','Z.A RACING')
s=s.replace('Lago di Sera','NIGHT RUN · ALPINE CIRCUIT')
s=s.replace('Opening the route','Preparing Z.A Racing')
s=s.replace('</head>','<style>.za-wordmark{font:900 clamp(30px,4.2vw,78px)/.9 Arial,sans-serif;letter-spacing:-.055em;color:#f5f7fb;text-shadow:0 3px 28px #000}.za-wordmark i{font-style:normal;color:#ef4052;letter-spacing:.09em;font-size:.56em;margin-left:.18em}#load .brand{width:auto!important}#load .routeName{color:#ef5361;letter-spacing:.31em;font-weight:800}#load #plateName{color:#fff}#load #platePlace{color:#ef5361;letter-spacing:.12em}</style>\n</head>')
p.write_text(s)
# Keep the custom ZA hero artwork on the loader instead of cycling back to STRADA's gallery.
(root/'src'/'plates.js').write_text("export const plates=[];\nexport function showPlates(){return ()=>{}}\n")
# Give local save data and exported photos ZA Racing names.
m=root/'src'/'main.js'
t=m.read_text().replace("const saveKey='strada-passo-sera-1'","const saveKey='za-racing-alpine-night-run-1'")
t=t.replace("a.download='Strada - '+name","a.download='Z.A Racing - '+name")
m.write_text(t)
PY
test "$(git -C "$STRADA_DIR" rev-parse HEAD)" = "$STRADA_COMMIT"
test -s "$STRADA_DIR/src/renderer.js"
test -s "$STRADA_DIR/src/main.js"
test -s "$STRADA_DIR/LICENSE"
cp "$STRADA_DIR/LICENSE" "$ROOT/dist/STRADA-LICENSE.txt"

# Build STRADA directly into the deployment root. Its original index.html and
# bundled runtime become ZA Racing's homepage/game; no landing-page CTA or
# navigation to a separate /strada route.
(
  cd "$STRADA_DIR"
  npm ci --no-audit --no-fund
  npm run build -- --base=./ --outDir "$ROOT/dist"
)
cp "$ROOT/STRADA-LICENSE.txt" "$ROOT/dist/STRADA-LICENSE.txt"
