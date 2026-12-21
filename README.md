# 🎨 Paxel Motion Framework

A lightweight **pixel art** and **environment simulation** framework for HTML Canvas, perfect for retro‑style visuals and smooth motion design animations.


## ✨ Features

- 🖌 **Pixel‑perfect rendering** for authentic retro aesthetics
- 🕹 **Pluggable mods**: plain, palette, LCD, CRT and phosphor looks with typed options
- 🧬 **Particle procedures**: composable render-only chains for dithering, motion, noise and pulsing
- 🌦 **Environment simulation**: forces, collisions and physics
- 🧩 Modular API for drawing, animating, and composing scenes
- ⚡ Optimized for performance in modern browsers with webgl
- 📦 Typescript with zero runtime dependencies

## 🚀 Projects

Here will be listed all the known applications using this framework in any creative way:
- 🎨 **Paxel Motion App** : a free drawing and motion graphics pixel art application, to let everyone experiment with retro visuals and imagination. Is developed and maintained by the same developer of the framework. Give it a try: [Paxel Motion App](https://paxelmotionapp.com/).
<img src="./public/docs/paxelmotionapp_v1.png" alt="Paxel Motion App Screenshot" width="500px">

---

## 📥 Installation & Build

This library is **not published on npm**. You can install it in two ways:

1. **Clone and build manually**
   ```bash
   git clone https://github.com/fpetcast/paxel-motion-framework
   cd paxel-motion-framework
   npm install
   npm run build
   ```
2. **Download the build folder directly** :
   the build folder is updated with the latest stable release.
   Copy it directly into your project and import from there.

The **build** folder contains `index.js` (ESM), `index.mjs` (minified ESM) and `index.d.ts` for types.

---

## 🧪 Development

```bash
npm run typecheck   # tsc --noEmit
npm test            # Vitest, headless
npm run build       # regenerate build/
```

Unit tests cover the simulation core, particle procedures, batch writes, renderer helpers and mod runtime. Browser smoke demos run against the built files: serve the repository root over HTTP and open `demos/mod-gallery.html`, `demos/batch-write-smoke.html` or `demos/procedure-smoke.html` (browsers do not load ES modules from `file://`).

---

## 💾 Usage

### 📋 Configuration

For an immediate start you can just import the renderer class and initialize
with a canvas html

```typescript
import { PaxelRenderer } from "./build";
const canvas = document.createElement("canvas");
document.body.appendChild(canvas);

const paxelRenderer = new PaxelRenderer(canvas);
```

For advanced configuration, you can import the type to pass optional config object as second
argument to the class

```typescript
import { PaxelRenderer, type PaxelRendererConfig } from "./build";

const canvas = document.createElement("canvas");
document.body.appendChild(canvas);

export const config: PaxelRendererConfig = {
  init: true, // initialize without calling the init method
  canExport: true, // preserve the drawing buffer so the canvas can be read back
  defaultLayer: "default", // default layer name
  canvas: {
    width: 640, // will set canvas width
    height: 640, // will set canvas height
  },
  grid: {
    rows: 16, // number of rows
    columns: 16, // number of columns
  },
};

const paxelRenderer = new PaxelRenderer(canvas, config);
```

### 🎇 Rendering

Now let's begin to draw something on the screen: calling this function
after initialization to display a frame border around the canvas.

```typescript
function effect(
  paxelRenderer: PaxelRenderer,
  config: PaxelRendererConfig,
  intervalDuration: number = 100,
  color: string = "#000000" // rgba or hex color
) {
  const maxRows = config.grid.rows;
  const maxColumns = config.grid.columns;
  let row = 0;
  let column = 0;

  const interval = setInterval(() => {
    if (row < maxRows) {
      paxelRenderer.putPixel(row, 0, color);
      paxelRenderer.putPixel(maxRows - 1 - row, maxColumns - 1, color);
      row++;
    }

    if (column < maxColumns) {
      paxelRenderer.putPixel(0, column, color);
      paxelRenderer.putPixel(maxRows - 1, maxColumns - 1 - column, color);
      column++;
    }

    if (row >= maxRows && column >= maxColumns) {
      clearInterval(interval);
    }
  }, intervalDuration);
}

effect(paxelRenderer, config, 50, "#ffffff");
```

Using **putPixel** method we can show pixels at specific positions
based on the grid defined in configuration.

When many positions change at once, use **putPixels** to write them in a single
pass and redraw the canvas once. It takes an array of `PixelWrite` records
(`row`, `column`, optional `color`) and an optional target layer.

```typescript
import { PaxelRenderer, type PixelWrite } from "./build";

paxelRenderer.addLayer("above-default-layer");

const cells: PixelWrite[] = [
  { row: 2, column: 4, color: "#ffffff" },
  { row: 2, column: 5, color: "#ffffff" },
  { row: 3, column: 4, color: "#ffcc00" },
];

paxelRenderer.putPixels(cells, "above-default-layer");
```

Positions are applied in order: a repeated integer coordinate keeps the last
color and does not create a second particle. Coordinates must be integers; a
non-integer batch is rejected before mutating the layer or changing the active
layer. An omitted color uses the renderer default draw color, and an empty array
does nothing (no active layer change, no draw). The supplied layer stays active
afterwards, exactly like **putPixel**.

**putPixels** batches the *write burst*, not per-frame rendering: it draws once
after the whole array is written. It removes the O(N²) cost of calling
**putPixel** in a loop while composing a scene, not the per-frame cost of
animating it.

Compare both paths in `demos/batch-write-smoke.html` (serve the repository root
and open the page).

It's also possible to draw using the position in pixel relative to
the screen, for example detecting the click and draw pixels
at grid positions using **drawAt** method

```typescript
import { PaxelRenderer } from "./build";
const canvas = document.createElement("canvas");
document.body.appendChild(canvas);

const paxelRenderer = new PaxelRenderer(canvas);
const selectedColor = "#000000";
canvas.addEventListener("click", (e) => {
  paxelRenderer.drawAt(e.offsetX, e.offsetY, selectedColor);
});
```

### 📚 Layers
By default all the pixels will be drawn on the same layer, but
there is a **stack mechanism** to create overlays and complex backgrounds
using  **layers**. You can add a layer with a given name using **addLayer**
and use it as the new active layer with **setActiveLayer**.

```typescript
const newLayerName = "above-default-layer";
paxelRenderer.addLayer(newLayerName);
paxelRenderer.setActiveLayer(newLayerName);
```

The active layer will be used by default when calling the drawing pixels functions **putPixel** and **drawAt**. 
There are other common features relative to layers like
**getLayers** to get the names of all registered layers or **removeLayerByName**
to remove them by name

```typescript
const removeLayerName = "remove-me";
paxelRenderer.removeLayerByName(removeLayerName);
```

Another important feature of layers is that they can be cleared from
all the pixels rendered on them. To clear a single layer, just call
**clearLayer** method, but as a good shortcut to completely clear
the frame **clearAllLayers** should do the trick.

```typescript
const clearLayerName = "clear-me";
paxelRenderer.clearLayer(clearLayerName);

// this should remove all pixels from the frame and layers
paxelRenderer.clearAllLayers();
```

The visibiltiy of layers could be managed using **setLayerVisibility**.

```typescript
const notVisible = "not-visible";
paxelRenderer.setLayerVisibility(notVisible, false);
```

### 🎛 Mods
Each renderer applies exactly one **mod**: a shader program, its typed options and — for `phosphor` — a CPU companion. `setMod` returns `true` on success and `false` on invalid input or shader failure, keeping the previous mod active.

```typescript
paxelRenderer.setMod("crt", { scanlines: 0.5, curvature: 0.2 });
paxelRenderer.setMod("phosphor", { persistenceMs: 900 });

// same mod: merges options, reuses the program and keeps existing trails
paxelRenderer.setMod("phosphor", { glow: 0.8 });

// custom palette colors replace the preset
paxelRenderer.setMod("palette", {
  preset: "gameboy",
  colors: ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"],
  dithering: 0.25,
});

// pass colors: undefined to return to the preset
paxelRenderer.setMod("palette", { colors: undefined });

// baseline look, same particles and colors
paxelRenderer.setMod("plain");
```

`setMod` also works before `init()` and while playback is stopped; it redraws immediately. A different mod starts from its defaults plus the options passed in that call and never rewinds positions, colors or playback time.

Shader mods change only the look: particle colors and positions stay untouched, so returning to `plain` restores the original appearance at once.

| Mod | Options (default) |
|---|---|
| `plain` | none — baseline look |
| `palette` | `preset` (`"pico8"`; also `"gameboy"`, `"cga"`, `"mono"`), `colors` (1–16 hex or RGB strings, overrides the preset), `dithering` (`0.5`, 0–1) |
| `lcd` | `gap` (`0.18`, 0–0.45) |
| `crt` | `scanlines` (`0.35`), `vignette` (`0.25`), `flicker` (`0.05`), `curvature` (`0`, 0–0.5) |
| `phosphor` | `persistenceMs` (`600`, 50–5000), `glow` (`0.5`, 0–1), `maxTrailParticles` (`2048`, 64–16384) |

Numeric options are clamped to their ranges; `NaN`, wrong types and invalid presets or colors are rejected. `phosphor` leaves render-only afterimages at previous positions: they decay over `persistenceMs` and are cleared by `reset()` or by switching away from the mod.

`u_time` follows active playback: it starts at zero, advances only while running, pauses without jumping and returns to zero on `reset()`.

### 🧬 Particle Procedures
Particle procedures are **render-only** transformations applied to a layer while
drawing. They do not mutate the source particles: physics keeps operating on the
original positions, colors and visibility, and clearing the chain restores the
original output immediately.

Use **setLayerProcedures** to replace the chain of a layer. A chain can contain
up to four stages, evaluated in declaration order. It returns `true` on success
and `false` for a missing layer or invalid options, keeping the previous chain
active. Pass an empty array to remove all procedures from the layer.

```typescript
paxelRenderer.setLayerProcedures("main", [
  {
    name: "ordered-dither",
    options: { palette: ["#111827", "#ffcc00"], strength: 0.8 },
  },
  { name: "oscillate", options: { amplitudeY: 2, cyclesPerLoop: 2 } },
  { name: "visibility-pulse", options: { dutyCycle: 0.75 } },
]);

// back to the original rendering
paxelRenderer.setLayerProcedures("main", []);
```

Stage options are optional and merge with their defaults. `translate`,
`oscillate` and `noise-displace` update the derived grid coordinate as well as
the position, so later stages such as `ordered-dither` or spatial phase offsets
see the transformed cell.

| Procedure | Options (default, range) |
|---|---|
| `translate` | `x` (`0`, -128–128 integer cells), `y` (`0`, -128–128 integer cells) |
| `ordered-dither` | `palette` (`["#000000", "#ffffff"]`, 2–16 hex or rgb(a) colors), `matrix` (`"bayer4"` only), `strength` (`0.5`, 0–1), `contrast` (`0`, -1–1), `brightness` (`0`, -1–1), `alphaThreshold` (`0.5`, 0–1) |
| `oscillate` | `amplitudeX` / `amplitudeY` (`0`, 0–16 cells), `spatialPhaseX` / `spatialPhaseY` (`0`, -8–8), `cyclesPerLoop` (`2`, 1, 2 or 4), `phase` (`0`, 0–1), `snapToGrid` (`true`) |
| `noise-displace` | `amplitude` (`0`, 0–16 cells), `updatesPerLoop` (`16`, 8, 16 or 32), `seed` (`0`, 0–4294967295 integer), `phase` (`0`, 0–1), `snapToGrid` (`true`) |
| `visibility-pulse` | `cyclesPerLoop` (`2`, 1, 2 or 4), `dutyCycle` (`0.5`, 0.05–0.95), `phase` (`0`, 0–1) |

Numeric options are clamped to their ranges; `NaN`, wrong types, invalid
palettes and unsupported choices are rejected. Procedure time follows the active
playback and the loop configured with **setLoopDuration** (or
`simulation.loop.loopAfterMs` at construction): `reset()` returns the loop phase
to zero, and changing the loop duration keeps both physics loops and procedural
phase aligned.

#### Deterministic manual frames

Stop playback and use **renderFrame** to advance an exact number of fixed-step
frames without `requestAnimationFrame`. A backward index rewinds and replays
deterministically, including physics and mod companions. The method returns
`false` while playback is running or when the index is not a non-negative
integer.

```typescript
paxelRenderer.stop();
paxelRenderer.renderFrame(0);   // first frame
paxelRenderer.renderFrame(12);  // advance to fixed-step frame 12
paxelRenderer.renderFrame(3);   // rewind and replay to frame 3
```

Open `demos/procedure-smoke.html` to compare the built-in procedures, manual
frames and mods against the built renderer.

### 👾 Physics
One of the coolest things you can do is to make static objects
start moving, like a magician, or nowadays like animators.

The framework supports a **fixed-step loop** that can be controlled
as you like using three methods.

```typescript
paxelRenderer.start(); // start physics simulation
paxelRenderer.stop(); // stop physics simulation
paxelRenderer.reset(); // rewind: restore positions and brightness, unfreeze and show every particle, clear trails and playback time
```

But playing a physics simulation will involve to register **forces**
and possibly **loops**, to see all the pixels on the specified layers moving with a pattern.

Start simple, set a **force** on the renderer, this by default will only create
the **vector** which will be **added to the position** of the layers. Only the **layers**
that are **subscribed to the force** will be impacted when playing the simulation.

```typescript
// this will create a force in the simulation with the specified vector and a name
const force = {
  x: 1,
  y: 0
};
paxelRenderer.createForce("wind", force);

// create a layer or register one yet created to the force
const movingLayer = "moving-layer"
paxelRenderer.applyForce(movingLayer);

paxelRenderer.start(); // to see the force in action
```

You can also define the target **FPS** (but really always depends on the web browser),
and the **loop time**. Applying the loop on specific layers will trigger 
a **restart** for all the pixels involved, that will return to the **original positions** 
like in an animation cycle.

```typescript
// target FPS (15 by default); non-positive or non-finite values and values
// above the default 60 cap are rejected with a warning
let fps = 15;
paxelRenderer.setFPS(fps);

// define the loop time in seconds; returns false and warns on invalid values
let seconds = 2;
const accepted = paxelRenderer.setLoopDuration(seconds);

const loopedLayer = "looped-layer"
paxelRenderer.applyLoop(loopedLayer);

paxelRenderer.start(); // to see the layer looping cycle
```