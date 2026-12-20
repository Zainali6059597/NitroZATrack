#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# Build from the complete, pinned STRADA source tree. Nothing from the legacy
# ZA renderer is used as a fallback: a failed STRADA build must fail closed.
STRADA_COMMIT="49c6e860c5370dbeac152e8b1a59f57cb88c219a"
STRADA_DIR="$ROOT/.strada-runtime"
ARCHIVE="$ROOT/.strada-source.tar.gz"
rm -rf "$ROOT/dist" "$STRADA_DIR" "$ARCHIVE"
mkdir -p "$STRADA_DIR"
curl -fL --retry 4 --retry-all-errors \
  "https://codeload.github.com/Leonxlnx/Strada/tar.gz/$STRADA_COMMIT" \
  -o "$ARCHIVE"
tar -xzf "$ARCHIVE" --strip-components=1 -C "$STRADA_DIR"
test -s "$STRADA_DIR/LICENSE"
test -s "$STRADA_DIR/src/renderer.js"
test -s "$STRADA_DIR/src/drive.js"
test -s "$STRADA_DIR/src/main.js"

node "$ROOT/scripts/prepare-strada.mjs" "$STRADA_DIR"
ZA_STRADA_ROOT="$STRADA_DIR" "$ROOT/node_modules/.bin/vite" build "$STRADA_DIR" \
  --config "$ROOT/scripts/strada.vite.config.mjs" \
  --base=./ --outDir "$ROOT/dist" --emptyOutDir
cp "$STRADA_DIR/LICENSE" "$ROOT/dist/STRADA-LICENSE.txt"
node "$ROOT/scripts/validate-strada.mjs" "$STRADA_DIR" "$ROOT/dist"
rm -rf "$STRADA_DIR" "$ARCHIVE"
