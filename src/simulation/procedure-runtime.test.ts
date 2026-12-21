import { describe, expect, it, vi } from "vitest";
import type { ParticleProcedureSpec } from "../interfaces/procedures";
import type { ModCompanion, LayersSource } from "../interfaces/simulation";
import { createParticle } from "../test/helpers/fixtures";
import { createSimulation } from "../test/helpers/simulation";
import { getBuiltinProcedure } from "../procedures/builtins";
import { installFrameClock } from "../test/helpers/frame-clock";
import { PhosphorCompanion } from "../mods/phosphor/companion";
import { normalizePhosphorOptions } from "../mods/phosphor/options";

const translate: ParticleProcedureSpec = {
  name: "translate",
  options: { x: 1, y: 0 },
};

const oscillate: ParticleProcedureSpec = {
  name: "oscillate",
  options: {
    amplitudeX: 0,
    amplitudeY: 1,
    spatialPhaseX: 0,
    spatialPhaseY: 0,
    cyclesPerLoop: 1,
    phase: 0,
    snapToGrid: true,
  },
};

function setup() {
  const created = createSimulation({
    config: { targetFPS: 10 },
  });
  created.simulation.setGridOptions({ rows: 16, columns: 16, cellSize: 8 });
  const layer = created.layers.create("main");
  const source = createParticle(0, 0, 8, "#ffffff");
  layer.particles.push(source);
  return { ...created, layer, source };
}

describe("Particle Procedure runtime integration", () => {
  it("derives rendered particles without mutating the source layer", () => {
    const { simulation, layer, source } = setup();

    expect(simulation.setLayerProcedures(layer, [translate])).toBe(true);
    const rendered = simulation.getRenderParticles();

    expect(rendered).toHaveLength(1);
    expect(rendered[0].position).toEqual({ x: 8, y: 0 });
    expect(source.position).toEqual({ x: 0, y: 0 });
    expect(layer.particles[0]).toBe(source);
  });

  it("keeps the previous chain when a new chain is invalid", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { simulation, layer } = setup();

    expect(simulation.setLayerProcedures(layer, [translate])).toBe(true);
    expect(simulation.setLayerProcedures(layer, [{ name: "missing", options: {} }])).toBe(false);
    expect(simulation.getRenderParticles()[0].position).toEqual({ x: 8, y: 0 });
  });

  it("evaluates chains in declared order and invalidates stale output", () => {
    const { simulation, layer } = setup();

    simulation.setLayerProcedures(layer, [
      translate,
      { name: "translate", options: { x: 1, y: 0 } },
    ]);
    expect(simulation.getRenderParticles()[0].position).toEqual({ x: 16, y: 0 });

    layer.particles[0].setPosition(32, 0);
    expect(simulation.getRenderParticles()[0].position).toEqual({ x: 48, y: 0 });
  });

  it("passes a stable derived Layers view to the Mod companion", () => {
    const clock = installFrameClock();
    const { simulation, layer } = setup();
    const seen: LayersSource[] = [];
    const companion: ModCompanion = {
      update: vi.fn((_dt, layers) => seen.push(layers)),
      configure: vi.fn(),
      reset: vi.fn(),
      deactivate: vi.fn(),
      forgetLayer: vi.fn(),
      getRenderParticles: vi.fn(() => []),
    };

    simulation.setLayerProcedures(layer, [translate]);
    simulation.setModCompanion(companion);
    simulation.start();
    clock.advance(100);
    clock.advance(100);

    expect(seen).toHaveLength(2);
    expect(seen[0].getAll()[0]).toBe(seen[1].getAll()[0]);
    expect(seen[0].getAll()[0].particles[0].position).toEqual({ x: 8, y: 0 });
  });

  it("renders deterministic manual frames with rewind and no rAF", () => {
    const clock = installFrameClock();
    const { simulation, layer, source } = setup();
    simulation.setLayerProcedures(layer, [oscillate]);

    expect(simulation.renderFrame(0)).toBe(true);
    expect(simulation.getRenderParticles()[0].position.y).toBe(0);

    expect(simulation.renderFrame(3)).toBe(true);
    expect(simulation.getRenderParticles()[0].position.y).toBe(8);

    expect(simulation.renderFrame(1)).toBe(true);
    expect(simulation.getRenderParticles()[0].position.y).toBe(0);

    expect(clock.pendingFrames).toBe(0);
    expect(source.position).toEqual({ x: 0, y: 0 });
  });

  it("caches a static stage while a later time-dependent stage advances", () => {
    const { simulation, layer } = setup();
    const dither = getBuiltinProcedure("ordered-dither");
    const oscillateProcedure = getBuiltinProcedure("oscillate");
    const ditherSpy = vi.spyOn(dither as never, "evaluate");
    const oscillateSpy = vi.spyOn(oscillateProcedure as never, "evaluate");

    simulation.setLayerProcedures(layer, [
      {
        name: "ordered-dither",
        options: { palette: ["#000000", "#ffffff"], strength: 0.5 },
      },
      oscillate,
    ]);

    simulation.renderFrame(0);
    simulation.renderFrame(1);

    expect(ditherSpy).toHaveBeenCalledTimes(1);
    expect(oscillateSpy).toHaveBeenCalledTimes(2);

    layer.particles[0].setColor("#000000");
    simulation.getRenderParticles();

    expect(ditherSpy).toHaveBeenCalledTimes(2);
  });

  it("rejects manual rendering while playback is running", () => {
    installFrameClock();
    const { simulation } = setup();

    simulation.start();
    expect(simulation.renderFrame(1)).toBe(false);
    simulation.stop();
  });

  it("rejects invalid manual frame indices without drawing", () => {
    const { simulation, onFrame } = setup();

    expect(simulation.renderFrame(-1)).toBe(false);
    expect(simulation.renderFrame(1.5)).toBe(false);
    expect(simulation.renderFrame(Number.NaN)).toBe(false);
    expect(simulation.renderFrame(Number.POSITIVE_INFINITY)).toBe(false);
    expect(onFrame).not.toHaveBeenCalled();
  });

  it("uses the loop duration configured at construction for procedures", () => {
    const created = createSimulation({
      config: { targetFPS: 10, loop: { loopAfterMs: 1000 } },
    });
    const layer = created.layers.create("main");
    layer.particles.push(createParticle(0, 0, 8));
    created.simulation.setGridOptions({ rows: 16, columns: 16, cellSize: 8 });
    created.simulation.setLayerProcedures(layer, [oscillate]);

    // Five 100 ms steps put playback at 0.5 s: half of the configured 1 s
    // loop, not a quarter of the 2 s default.
    created.simulation.renderFrame(5);

    expect(created.simulation.getRenderParticles()[0].position.y).toBe(0);
  });

  it("rewinds physics consistently on manual frames and matches playback", () => {
    const clock = installFrameClock();
    const { simulation, layer, source } = setup();
    simulation.forceSystem.upsertForce("wind", { x: 1, y: 0 });
    simulation.forceSystem.addForceToLayer(layer, "wind");
    simulation.forceSystem.apply(layer);

    simulation.renderFrame(3);
    expect(source.position.x).toBe(24);

    simulation.renderFrame(1);
    expect(source.position.x).toBe(8);

    simulation.reset();
    simulation.start();
    clock.advance(100);
    clock.advance(100);
    clock.advance(100);
    expect(source.position.x).toBe(24);
    simulation.stop();
  });

  it("hides phosphor afterimages after the last chain is removed", () => {
    const { simulation, layer } = setup();
    simulation.setModCompanion(
      new PhosphorCompanion(normalizePhosphorOptions({})),
    );
    simulation.setLayerProcedures(layer, [translate]);
    simulation.renderFrame(2);
    simulation.setLayerProcedures(layer, [
      { name: "translate", options: { x: 2 } },
    ]);
    simulation.renderFrame(3);

    expect(simulation.modRenderParticles).toHaveLength(1);

    simulation.setLayerProcedures(layer, []);
    layer.visible = false;

    expect(simulation.modRenderParticles).toHaveLength(0);
  });
});
