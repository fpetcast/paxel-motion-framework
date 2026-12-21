# Changelog

## 0.3.1

### Added

- Batched pixel writes through `PaxelRenderer.putPixels` with a single redraw per batch.
- Render-only particle procedures: `translate`, `ordered-dither`, `oscillate`, `noise-displace` and `visibility-pulse`.
- Typed partial procedure inputs and exported procedure option types.
- Deterministic manual frame rendering through `PaxelRenderer.renderFrame`.
- Browser smoke demos for batch writes and particle procedures.

### Fixed

- Procedure loop phase now respects `simulation.loop.loopAfterMs` configured in the renderer constructor.
- Phosphor afterimages no longer remain visible after removing the last procedure chain and hiding their layer.
- Spatial procedures now keep derived grid coordinates coherent for later stages.
- Invalid FPS and loop durations are rejected consistently; `setLoopDuration` reports success or failure.
- `putPixels` rejects non-integer coordinates before mutating layers or changing the active layer.

### Documentation

- Documented particle procedures, manual frames, option defaults and ranges, and the batch-write contract in the README.
