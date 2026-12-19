# Z.A Racing

**Private Mountain Drive** — the first Z.A Racing web build.

This repository contains the Z.A Racing build wrapper and its original brand layer. The driving simulation, route environment, vehicle systems and supporting assets are currently built on the open-source [STRADA project](https://github.com/Leonxlnx/Strada), which is distributed under the MIT License.

## Build

Run `npm run build`. The build script fetches the upstream STRADA source, applies the Z.A Racing identity layer, builds the Vite app, and places the deployable output in `dist/`.

The upstream MIT licence and third-party notices are copied into the deployment output. Those notices must remain with redistributed builds.

## Current scope

- Z.A Racing identity and loading screen
- Private mountain-drive experience based on the STRADA foundation
- Existing vehicle, road, camera, audio, settings and driving systems retained while Z.A Racing-specific features are developed

This is an early foundation build, not a claim that all planned Z.A Racing custom features are complete.
