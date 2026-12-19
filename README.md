# Z.A Racing

**Private Mountain Drive** — an original Z.A Racing driving prototype built alongside an open-source driving foundation.

## Original Z.A drive page

The project now includes a separate Z.A-authored Three.js driving page with:
- A straight multi-lane road and a looping roadside environment
- Seven selectable vehicle profiles: Porsche 911 Carrera S, Lamborghini Revuelto, McLaren 720S, Porsche 911 GT3 RS, Land Rover Defender, Mercedes-AMG GT and Mercedes-Benz G-Wagon
- Basic acceleration, braking, steering, speed display and three camera positions
- Keyboard, touch and standard gamepad input

The first-pass vehicle meshes are procedural visual prototypes, not licensed manufacturer 3D models. Vehicle names are used to identify the requested profiles; production-quality model assets and per-car tuned physics remain future integration work.

## STRADA foundation

The original route simulation remains available as a separate foundation. Its driving simulation, route environment, vehicle systems and supporting assets are based on [STRADA](https://github.com/Leonxlnx/Strada), distributed under the MIT License. Its licence and third-party notices are retained in the deployed output.

## Build

Run `npm run build`. The build wrapper fetches a pinned upstream STRADA revision, applies the Z.A brand layer, adds the original Z.A drive page and builds both pages with Vite.
