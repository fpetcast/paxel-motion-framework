import { describe, expect, it } from "vitest";
import type {
  ProcedureContext,
  ProcedureParticle,
  ParticleProcedureSpec,
} from "../interfaces/procedures";
import { ProcedureRegistry } from "./registry";
import { getBuiltinProcedure } from "./builtins";

const context = (overrides: Partial<ProcedureContext> = {}): ProcedureContext => ({
  grid: { rows: 16, columns: 16, cellSize: 8 },
  time: {
    timeSeconds: 0,
    frameIndex: 0,
    loopDurationSeconds: 2,
    loopTimeSeconds: 0,
    loopPhase: 0,
  },
  ...overrides,
});

function particle(overrides: Partial<ProcedureParticle> = {}): ProcedureParticle {
  return {
    id: "particle-1",
    sourceId: "particle-1",
    row: 1,
    column: 2,
    ordinal: 0,
    position: { x: 16, y: 8 },
    size: { x: 8, y: 8 },
    color: "#ffffff",
    brightness: 1,
    visible: true,
    ...overrides,
  };
}

function evaluate(spec: ParticleProcedureSpec, input = [particle()], ctx = context()) {
  const definition = getBuiltinProcedure(spec.name);
  if (!definition) {
    throw new Error(`missing ${spec.name}`);
  }
  const options = definition.normalizeOptions(spec.options);
  return definition.evaluate(input, options, ctx);
}

describe("procedure options and registry", () => {
  it("normalizes every built-in spec atomically", () => {
    const registry = new ProcedureRegistry();
    const chain = registry.normalizeChain([
      { name: "translate", options: { x: 2, y: -1 } },
      { name: "ordered-dither", options: { palette: ["#000000", "#ffffff"], strength: 0.7 } },
      { name: "oscillate", options: { amplitudeY: 2, cyclesPerLoop: 4 } },
      { name: "visibility-pulse", options: { dutyCycle: 0.33 } },
    ]);

    expect(chain).toHaveLength(4);
    expect(chain[0].options).toEqual({ x: 2, y: -1 });
  });

  it("rejects unknown, malformed and overlong chains without partial normalization", () => {
    const registry = new ProcedureRegistry();

    expect(() => registry.normalizeChain("nope")).toThrow();
    expect(() => registry.normalizeChain([{ name: "missing", options: {} }])).toThrow();
    expect(() => registry.normalizeChain([
      { name: "translate", options: { x: 1, y: 0 } },
      { name: "translate", options: { x: 1, y: 0 } },
      { name: "translate", options: { x: 1, y: 0 } },
      { name: "translate", options: { x: 1, y: 0 } },
      { name: "translate", options: { x: 1, y: 0 } },
    ])).toThrow();
    expect(() => registry.normalizeChain([
      { name: "translate", options: { x: "bad", y: 0 } },
    ])).toThrow();
  });
});

describe("Particle Procedures", () => {
  it("translates in cells without mutating source particles", () => {
    const source = particle();
    const output = evaluate(
      { name: "translate", options: { x: 2, y: -1 } },
      [source],
    );

    expect(output[0].position).toEqual({ x: 32, y: 0 });
    expect(output[0].id).toBe(source.id);
    expect(source.position).toEqual({ x: 16, y: 8 });
  });

  it("quantizes with Bayer and makes transparent input invisible", () => {
    const light = evaluate(
      {
        name: "ordered-dither",
        options: {
          palette: ["#000000", "#ffffff"],
          matrix: "bayer4",
          strength: 0,
          contrast: 0,
          brightness: 0,
          alphaThreshold: 0.5,
        },
      },
      [particle({ color: "#ffffff" })],
    );
    const clear = evaluate(
      {
        name: "ordered-dither",
        options: {
          palette: ["#000000", "#ffffff"],
          matrix: "bayer4",
          strength: 1,
          contrast: 0,
          brightness: 0,
          alphaThreshold: 0,
        },
      },
      [particle({ color: "#ffffff00" })],
    );

    expect(light[0].color).toBe("#ffffff");
    expect(clear[0].visible).toBe(false);
  });

  it("closes oscillation over the loop and preserves source state", () => {
    const spec: ParticleProcedureSpec = {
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
    const atRest = evaluate(spec, [particle()], context());
    const atQuarter = evaluate(spec, [particle()], context({
      time: {
        timeSeconds: 0.5,
        frameIndex: 1,
        loopDurationSeconds: 2,
        loopTimeSeconds: 0.5,
        loopPhase: 0.25,
      },
    }));
    const atLoop = evaluate(spec, [particle()], context({
      time: {
        timeSeconds: 2,
        frameIndex: 2,
        loopDurationSeconds: 2,
        loopTimeSeconds: 0,
        loopPhase: 0,
      },
    }));

    expect(atRest[0].position.y).toBe(8);
    expect(atQuarter[0].position.y).toBe(16);
    expect(atLoop[0].position.y).toBe(8);
  });

  it("makes seeded noise reproducible across repeated evaluations", () => {
    const spec: ParticleProcedureSpec = {
      name: "noise-displace",
      options: {
        amplitude: 2,
        updatesPerLoop: 8,
        seed: 42,
        phase: 0,
        snapToGrid: true,
      },
    };
    const ctx = context({
      time: {
        timeSeconds: 0.25,
        frameIndex: 1,
        loopDurationSeconds: 2,
        loopTimeSeconds: 0.25,
        loopPhase: 0.125,
      },
    });
    const first = evaluate(spec, [particle()], ctx);
    const second = evaluate(spec, [particle()], ctx);

    expect(first).toEqual(second);
    expect(first[0].position).not.toEqual({ x: 16, y: 8 });
  });

  it("pulses visibility deterministically", () => {
    const spec: ParticleProcedureSpec = {
      name: "visibility-pulse",
      options: { cyclesPerLoop: 1, dutyCycle: 0.5, phase: 0 },
    };
    const visible = evaluate(spec, [particle()], context());
    const hidden = evaluate(spec, [particle()], context({
      time: {
        timeSeconds: 1.5,
        frameIndex: 1,
        loopDurationSeconds: 2,
        loopTimeSeconds: 1.5,
        loopPhase: 0.75,
      },
    }));

    expect(visible[0].visible).toBe(true);
    expect(hidden[0].visible).toBe(false);
  });
});
