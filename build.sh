#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
rm -rf "$ROOT/dist"
# Standalone ZA Racing build: no Strada repository clone or runtime fetch.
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
npx vite build --base=./
cp "$ROOT/STRADA-LICENSE.txt" "$ROOT/dist/STRADA-LICENSE.txt"
