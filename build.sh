#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
SRC="$ROOT/.strada-source"
rm -rf "$SRC" "$ROOT/dist"
git clone --depth 1 https://github.com/Leonxlnx/Strada.git "$SRC"
(
  cd "$SRC"
  git fetch --depth 1 origin 49c6e860c5370dbeac152e8b1a59f57cb88c219a
  git checkout --detach FETCH_HEAD
)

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
html = html.replace('<p class="routeName">Passo Sera</p>', '<p class="routeName">PRIVATE MOUNTAIN DRIVE · BUILD 42</p>')
overlay = r"""
<div id="za-shell" aria-label="Z.A Racing main menu">
  <header class="za-top"><div class="za-logo"><b>Z.A</b><span>RACING</span></div><div class="za-private">PRIVATE DRIVE <i></i></div></header>
  <main class="za-main">
    <section class="za-copy"><p class="za-kicker">THE ROAD IS YOURS</p><h1>DRIVE<br><em>WITHOUT</em><br>LIMITS.</h1><p class="za-desc">A private mountain-road driving experience.</p>
      <div class="za-actions"><button id="za-drive" class="za-primary">ENTER THE DRIVE <span>↗</span></button><button id="za-garage" class="za-secondary">GARAGE</button><button id="za-settings" class="za-secondary">DRIVING GUIDE</button></div>
    </section>
    <aside class="za-car-preview"><div class="za-car-glow"></div><div class="za-car-shape"><div class="za-car-roof"></div><div class="za-car-body"></div><div class="za-wheel left"></div><div class="za-wheel right"></div></div><div class="za-car-caption"><span>01 / CURRENT DRIVE CAR</span><strong>PORSCHE 911</strong><small>GT3 RS · 992 GENERATION</small></div></aside>
  </main>
  <footer class="za-footer"><span>ZA RACING / BUILD 42</span><span>BLACKTOP. MOUNTAINS. PURE DRIVING.</span><span>© Z.A</span></footer>
  <section id="za-garage-panel" class="za-panel" hidden><button class="za-close" data-close>×</button><p class="za-kicker">YOUR COLLECTION</p><h2>THE GARAGE</h2><div class="za-car-grid">
    <button class="za-car-option selected" data-car="PORSCHE 911 GT3 RS"><span class="za-car-art porsche"></span><b>PORSCHE 911</b><small>GT3 RS · 992 · AVAILABLE</small></button>
    <button class="za-car-option locked" disabled><span class="za-car-art lambo"></span><b>LAMBORGHINI</b><small>HURACÁN STO · COMING SOON</small></button>
    <button class="za-car-option locked" disabled><span class="za-car-art revuelto"></span><b>LAMBORGHINI</b><small>REVUELTO · COMING SOON</small></button>
  </div><p class="za-note">Only the Porsche model is currently connected to the driving simulation. More cars will unlock when their 3D models and handling are integrated.</p></section>
  <section id="za-guide-panel" class="za-panel" hidden><button class="za-close" data-close>×</button><p class="za-kicker">QUICK GUIDE</p><h2>TAKE THE WHEEL</h2><div class="za-guide-grid"><div><b>W / ↑</b><span>ACCELERATE</span></div><div><b>S / ↓</b><span>BRAKE / REVERSE</span></div><div><b>A D / ← →</b><span>STEER</span></div><div><b>SPACE</b><span>HANDBRAKE</span></div><div><b>C</b><span>CHANGE CAMERA</span></div><div><b>ESC</b><span>PAUSE / MENU</span></div></div><p class="za-note">Controls shown are standard keyboard bindings; controller and mobile support depend on the underlying driving build.</p></section>
</div>
<script>
(() => {
 const shell=document.getElementById('za-shell');
 const garage=document.getElementById('za-garage-panel');
 const guide=document.getElementById('za-guide-panel');
 const close=()=>{garage.hidden=true;guide.hidden=true;};
 document.getElementById('za-garage').addEventListener('click',()=>{location.href='./za-drive.html';});
 document.getElementById('za-settings').addEventListener('click',()=>{garage.hidden=true;guide.hidden=false;});
 shell.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',close));
 document.getElementById('za-drive').addEventListener('click',()=>{location.href='./za-drive.html';});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!garage.hidden||e.key==='Escape'&&!guide.hidden)close();});
})();
</script>
"""
html = html.replace('</body>', overlay + '\n</body>')
p.write_text(html)

p = root / "src" / "style.css"
css = p.read_text()
css += """
/* Z.A Racing original front-end shell */
#za-shell{position:fixed;inset:0;z-index:99999;overflow:auto;background:radial-gradient(ellipse at 78% 45%,#182331 0,#0b1018 42%,#07090d 78%);color:#f5f7fb;font-family:Arial,Helvetica,sans-serif;letter-spacing:.04em}
#za-shell *{box-sizing:border-box}
.za-top,.za-footer{display:flex;align-items:center;justify-content:space-between;padding:25px clamp(20px,5vw,76px)}
.za-logo{display:flex;align-items:baseline;gap:9px;font-weight:900}.za-logo b{font-size:30px;letter-spacing:-3px;font-style:italic}.za-logo span{font-size:12px;letter-spacing:5px}
.za-private,.za-footer{font-size:9px;letter-spacing:2px;color:#8793a3}.za-private i{display:inline-block;width:6px;height:6px;background:#f04452;border-radius:50%;margin-left:9px;box-shadow:0 0 12px #f04452}
.za-main{min-height:calc(100% - 120px);display:grid;grid-template-columns:1fr 1.15fr;align-items:center;max-width:1440px;margin:auto;padding:20px clamp(20px,8vw,120px) 55px;gap:25px}
.za-kicker{font-size:10px;letter-spacing:4px;color:#f04452;font-weight:800}
.za-copy h1{font-size:clamp(48px,7vw,100px);line-height:.86;letter-spacing:-5px;margin:22px 0;font-weight:900}.za-copy h1 em{font-style:normal;color:#8c9bad}
.za-desc{color:#9ca8b7;font-size:13px;letter-spacing:.5px;margin-bottom:32px}
.za-actions{display:flex;flex-wrap:wrap;gap:10px}.za-actions button{border:1px solid #34404e;padding:15px 18px;background:#111923;color:#fff;font-size:10px;font-weight:800;letter-spacing:1.5px;cursor:pointer}
.za-actions .za-primary{background:#ed394a;border-color:#ed394a;color:#fff;min-width:205px}.za-primary span{float:right;margin-left:25px;font-size:15px}
.za-actions button:hover{filter:brightness(1.2);transform:translateY(-1px)}
.za-car-preview{height:420px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.za-car-glow{position:absolute;width:80%;height:55%;background:radial-gradient(ellipse,#28415a66,transparent 70%);filter:blur(12px)}
.za-car-shape{position:relative;width:min(90%,560px);height:180px;transform:skewX(-12deg);filter:drop-shadow(0 20px 28px #000)}
.za-car-body{position:absolute;left:4%;right:2%;bottom:35px;height:85px;border-radius:65% 30% 24% 22%;background:linear-gradient(165deg,#dce5ed 0%,#657587 26%,#202c3b 52%,#0c1119 80%);border-bottom:5px solid #e53d4d;clip-path:polygon(0 45%,10% 28%,31% 20%,44% 0,68% 7%,83% 31%,100% 42%,97% 83%,7% 92%)}
.za-car-roof{position:absolute;left:33%;top:20px;width:38%;height:82px;background:linear-gradient(120deg,#8295a7,#182532 60%);clip-path:polygon(0 100%,24% 8%,72% 0,100% 100%);border-top:2px solid #e4eaf1}
.za-wheel{position:absolute;bottom:12px;width:58px;height:58px;border:9px solid #080b10;background:radial-gradient(circle,#aeb8c3 0 20%,#313b46 22% 40%,#090c11 43%);border-radius:50%}
.za-wheel.left{left:18%}.za-wheel.right{right:14%}
.za-car-caption{position:absolute;bottom:10px;left:12%;display:flex;flex-direction:column;gap:7px}.za-car-caption span,.za-car-caption small{font-size:9px;letter-spacing:2px;color:#91a0b1}.za-car-caption strong{font-size:26px;letter-spacing:1px}
.za-footer{border-top:1px solid #202a35}
.za-panel{position:absolute;inset:0;background:rgba(5,8,13,.97);padding:clamp(25px,6vw,80px);overflow:auto}
.za-panel h2{font-size:clamp(36px,5vw,65px);margin:10px 0 32px;letter-spacing:-2px}
.za-close{position:absolute;right:35px;top:25px;background:none;border:0;color:#fff;font-size:42px;cursor:pointer}
.za-car-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;max-width:1100px}
.za-car-option{min-height:210px;text-align:left;background:#101721;border:1px solid #303d4c;color:white;padding:16px;display:flex;flex-direction:column;gap:10px}
.za-car-option.selected{border-color:#f04452}.za-car-option:disabled{opacity:.5}
.za-car-art{height:95px;display:block;background:radial-gradient(ellipse,#34485d,#101721 70%);position:relative}
.za-car-art:after{content:"";position:absolute;left:12%;right:10%;top:42px;height:30px;border-radius:70% 35% 30% 20%;background:linear-gradient(160deg,#e4e9ef,#596b7e 50%,#141c26);border-bottom:3px solid #ed394a;clip-path:polygon(0 40%,20% 25%,42% 0,70% 10%,100% 45%,94% 90%,7% 95%)}
.za-car-option b{font-size:13px;letter-spacing:1px}.za-car-option small{font-size:9px;letter-spacing:1px;color:#9ca8b7}
.za-note{max-width:850px;color:#8e9bab;font-size:11px;line-height:1.7;margin-top:25px}
.za-guide-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;max-width:850px}
.za-guide-grid div{background:#111923;border:1px solid #273442;padding:18px;display:flex;flex-direction:column;gap:9px}.za-guide-grid b{font-size:20px}.za-guide-grid span{font-size:9px;letter-spacing:1.5px;color:#9ca8b7}
.za-exit{opacity:0;transition:opacity .4s}
@media(max-width:760px){.za-main{grid-template-columns:1fr;padding-top:30px;gap:0}.za-car-preview{height:230px;grid-row:1}.za-copy h1{font-size:55px}.za-footer span:nth-child(2){display:none}.za-car-grid{grid-template-columns:1fr}.za-car-option{min-height:145px}.za-guide-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.za-top{padding:18px 20px}}

"""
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

cp "$ROOT/za-drive.html" "$SRC/za-drive.html"
cp "$ROOT/vite.config.js" "$SRC/vite.config.js"
cp "$ROOT/src/za-drive.js" "$SRC/src/za-drive.js"
# Reuse Strada's MIT-licensed GPU pixel-budget policy in the ZA driving renderer.
cp "$SRC/src/fidelity.js" "$SRC/src/strada-fidelity.js"
cp "$ROOT/src/strada-compat.js" "$SRC/src/strada-compat.js"
cp "$ROOT/src/za-drive.css" "$SRC/src/za-drive.css"
cp "$ROOT/webgl-diagnostics.html" "$SRC/webgl-diagnostics.html"
cp "$ROOT/src/webgl-diagnostics.js" "$SRC/src/webgl-diagnostics.js"
cp "$ROOT/src/webgl-diagnostics.css" "$SRC/src/webgl-diagnostics.css"

# Fail the deployment early if wheel-rig or handling invariants regress.
node --check "$ROOT/src/za-drive.js"
node "$ROOT/scripts/validate-drive.mjs" "$ROOT/src/za-drive.js"

# Download the seven distinct, game-ready CC BY 4.0 vehicle meshes into the app.
# Self-host them in the deployment so gameplay does not depend on third-party CORS.
CAR_DIR="$SRC/public/assets/cars"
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
root = Path(sys.argv[1])
assets = sorted(root.glob('*.glb'))
if len(assets) != 7:
    raise SystemExit(f'Expected seven GLB assets, found {len(assets)}')
for asset in assets:
    data = asset.read_bytes()[:12]
    if len(data) < 12 or data[:4] != b'glTF':
        raise SystemExit(f'Invalid GLB header: {asset.name}')
    if asset.stat().st_size < 1024:
        raise SystemExit(f'GLB asset unexpectedly small: {asset.name}')
    print(f'GLB preflight PASS: {asset.name} ({asset.stat().st_size} bytes)')
PY
cat > "$CAR_DIR/CREDITS.txt" <<'EOF'
Vehicle models by vinish.dev — https://vinish.dev/free-3d-models/
Licensed under Creative Commons Attribution 4.0 (CC BY 4.0).
Included models:
- Rear-Engine Sports Coupe
- Mid-Engine Supercar
- Hypercar
- Track Day Coupe
- Boxy Off-Roader
- Grand Tourer
- Ranger 4x4
Models are original unbranded designs, not replicas of named manufacturers.
EOF

npm --prefix "$SRC" ci --no-audit --no-fund
npm --prefix "$SRC" run build
mkdir -p "$ROOT/dist"
cp -a "$SRC/dist/." "$ROOT/dist/"
cp "$SRC/LICENSE" "$ROOT/dist/STRADA-LICENSE.txt"
for f in LICENSE THREE-LICENSE.txt QR-LICENSE.txt; do
  if [ -f "$SRC/$f" ]; then cp "$SRC/$f" "$ROOT/dist/$f"; fi
done
