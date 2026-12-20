# Z.A Racing

**Private Mountain Drive** — a Z.A Racing experience built around the original open-source STRADA driving simulation.

## Main game: STRADA runtime

The primary **ENTER THE DRIVE** button launches the actual STRADA game at `/strada/`, built from the pinned upstream revision:

- Upstream: [Leonxlnx/Strada](https://github.com/Leonxlnx/Strada)
- Pinned revision: `49c6e860c5370dbeac152e8b1a59f57cb88c219a`
- The original `src/renderer.js`, `src/main.js`, vehicle simulation, route, landscape, traffic, weather, lighting, audio, cockpit, damage and game systems are built from upstream source.
- The upstream MIT licence is included in the deployed output as `STRADA-LICENSE.txt`.

This is a real upstream game build, not a reimplementation or a compatibility shim. The revision is pinned so the game cannot silently change when upstream moves.

## Z.A prototype

The earlier Z.A-authored Three.js prototype remains available at `/za-drive.html` for comparison and development. It includes seven selectable vehicle profiles, keyboard/touch/gamepad controls, a basic road, speed display and camera positions. Its first-pass vehicle meshes are visual prototypes, not licensed manufacturer models.

## Build

Run `npm run build`. The build validates the Z.A prototype, builds the Z.A landing page and diagnostics, fetches the pinned STRADA revision, installs its locked dependencies, and builds the full STRADA game into `dist/strada/`.

The build requires Git, Node.js/npm, Python 3 and curl. STRADA's original project instructions and tests are documented in its upstream README.

## Deployment safety

Changes for STRADA integration are developed on `integrate/strada-runtime`. Production deployment is not part of this change.
