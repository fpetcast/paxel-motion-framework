import type {
  OrderedDitherProcedureSpec,
  OscillateProcedureSpec,
  NoiseDisplaceProcedureSpec,
  TranslateProcedureSpec,
  VisibilityPulseProcedureSpec,
  ProcedureParticle,
} from "../interfaces/procedures";
import {
  defineProcedure,
  type ParticleProcedureDefinition,
} from "./definition";
import { normalizePhase } from "./time";
import {
  normalizeNoiseDisplaceOptions,
  normalizeOrderedDitherOptions,
  normalizeOscillateOptions,
  normalizeTranslateOptions,
  normalizeVisibilityPulseOptions,
} from "./options";

const BAYER_4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
] as const;

function cloneParticle(
  particle: ProcedureParticle,
  changes: Partial<ProcedureParticle> = {},
): ProcedureParticle {
  return {
    id: changes.id ?? particle.id,
    sourceId: changes.sourceId ?? particle.sourceId,
    row: changes.row ?? particle.row,
    column: changes.column ?? particle.column,
    ordinal: changes.ordinal ?? particle.ordinal,
    position: changes.position ?? particle.position,
    size: changes.size ?? particle.size,
    color: changes.color ?? particle.color,
    brightness: changes.brightness ?? particle.brightness,
    visible: changes.visible ?? particle.visible,
  };
}

function moveParticle(
  particle: ProcedureParticle,
  dx: number,
  dy: number,
  cellSize: number,
): ProcedureParticle {
  const size = Math.max(1, cellSize);
  const x = particle.position.x + dx;
  const y = particle.position.y + dy;

  return cloneParticle(particle, {
    position: { x, y },
    row: Math.floor(y / size),
    column: Math.floor(x / size),
  });
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function parseColor(value: string): [number, number, number, number] {
  const color = value.trim();
  const hex = color.match(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);

  if (hex) {
    const raw = hex[1];
    const red = parseInt(raw.slice(0, 2), 16) / 255;
    const green = parseInt(raw.slice(2, 4), 16) / 255;
    const blue = parseInt(raw.slice(4, 6), 16) / 255;
    const alpha = raw.length === 8 ? parseInt(raw.slice(6, 8), 16) / 255 : 1;
    return [red, green, blue, alpha];
  }

  const rgb = color.match(
    /^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/,
  );

  if (!rgb) {
    return [1, 1, 1, 1];
  }

  const channel = (raw: string | undefined): number => {
    if (!raw) {
      return 1;
    }

    if (raw.endsWith("%")) {
      return clamp01(parseFloat(raw) / 100);
    }

    return clamp01(parseFloat(raw) / 255);
  };

  return [channel(rgb[1]), channel(rgb[2]), channel(rgb[3]), channel(rgb[4])];
}

function hashString(value: string): number {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function mixHash(seed: number, value: number, axis: number): number {
  let hash = seed ^ Math.imul(value + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(axis + 1, 0xc2b2ae35);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

function unitFromHash(hash: number): number {
  return hash / 4294967296;
}

const translate = defineProcedure<TranslateProcedureSpec["options"]>({
  name: "translate",
  timeDependent: false,
  normalizeOptions: normalizeTranslateOptions,
  evaluate(input, options, context) {
    const cellSize = context.grid.cellSize;
    const dx = options.x * cellSize;
    const dy = options.y * cellSize;

    if (dx === 0 && dy === 0) {
      return input;
    }

    return input.map((particle) => moveParticle(particle, dx, dy, cellSize));
  },
});

const orderedDither = defineProcedure<OrderedDitherProcedureSpec["options"]>({
  name: "ordered-dither",
  timeDependent: false,
  normalizeOptions: normalizeOrderedDitherOptions,
  evaluate(input, options) {
    const palette = options.palette.map((value) => ({
      value,
      rgba: parseColor(value),
    }));

    return input.map((particle) => {
      if (!particle.visible) {
        return cloneParticle(particle);
      }

      const sourceRgba = parseColor(particle.color);

      if (sourceRgba[3] <= 0 || sourceRgba[3] < options.alphaThreshold) {
        return cloneParticle(particle, { visible: false });
      }

      const adjusted = sourceRgba.map((channel, index) =>
        index < 3
          ? clamp01((channel - 0.5) * (1 + options.contrast) + 0.5 + options.brightness)
          : channel,
      );

      const matrixColumn = (particle.column % 4 + 4) % 4;
      const matrixRow = (particle.row % 4 + 4) % 4;
      const matrixEntry = BAYER_4[matrixRow * 4 + matrixColumn];
      const offset = ((matrixEntry + 0.5) / 16 - 0.5) * options.strength;
      const target = adjusted.map((channel, index) =>
        index < 3 ? clamp01(channel + offset) : channel,
      );

      let best = palette[0];
      let bestDistance = Number.POSITIVE_INFINITY;

      for (const candidate of palette) {
        const delta0 = target[0] - candidate.rgba[0];
        const delta1 = target[1] - candidate.rgba[1];
        const delta2 = target[2] - candidate.rgba[2];
        const distance = delta0 * delta0 + delta1 * delta1 + delta2 * delta2;

        if (distance < bestDistance) {
          bestDistance = distance;
          best = candidate;
        }
      }

      return cloneParticle(particle, { color: best.value });
    });
  },
});

const oscillate = defineProcedure<OscillateProcedureSpec["options"]>({
  name: "oscillate",
  timeDependent: true,
  normalizeOptions: normalizeOscillateOptions,
  evaluate(input, options, context) {
    if (options.amplitudeX === 0 && options.amplitudeY === 0) {
      return input;
    }

    const cellSize = context.grid.cellSize;
    const phase = normalizePhase(context.time.loopPhase + options.phase);

    return input.map((particle) => {
      const angle = 2 * Math.PI * (
        options.cyclesPerLoop * phase +
        options.spatialPhaseX * particle.column +
        options.spatialPhaseY * particle.row
      );
      const rawX = options.amplitudeX * Math.sin(angle) * cellSize;
      const rawY = options.amplitudeY * Math.sin(angle) * cellSize;
      const x = options.snapToGrid ? Math.round(rawX / cellSize) * cellSize : rawX;
      const y = options.snapToGrid ? Math.round(rawY / cellSize) * cellSize : rawY;

      return moveParticle(particle, x, y, cellSize);
    });
  },
});

const noiseDisplace = defineProcedure<NoiseDisplaceProcedureSpec["options"]>({
  name: "noise-displace",
  timeDependent: true,
  normalizeOptions: normalizeNoiseDisplaceOptions,
  evaluate(input, options, context) {
    if (options.amplitude === 0) {
      return input;
    }

    const cellSize = context.grid.cellSize;
    const phase = normalizePhase(context.time.loopPhase + options.phase);
    const step = Math.min(
      options.updatesPerLoop - 1,
      Math.floor(phase * options.updatesPerLoop),
    );

    return input.map((particle) => {
      const identity = mixHash(hashString(particle.sourceId), particle.ordinal, step);
      const xNoise = unitFromHash(mixHash(identity, options.seed, 0)) * 2 - 1;
      const yNoise = unitFromHash(mixHash(identity, options.seed, 1)) * 2 - 1;
      const rawX = xNoise * options.amplitude * cellSize;
      const rawY = yNoise * options.amplitude * cellSize;
      const x = options.snapToGrid ? Math.round(rawX / cellSize) * cellSize : rawX;
      const y = options.snapToGrid ? Math.round(rawY / cellSize) * cellSize : rawY;

      return moveParticle(particle, x, y, cellSize);
    });
  },
});

const visibilityPulse = defineProcedure<VisibilityPulseProcedureSpec["options"]>({
  name: "visibility-pulse",
  timeDependent: true,
  normalizeOptions: normalizeVisibilityPulseOptions,
  evaluate(input, options, context) {
    const local = normalizePhase(
      (context.time.loopPhase + options.phase) * options.cyclesPerLoop,
    );

    return input.map((particle) =>
      cloneParticle(particle, {
        visible: particle.visible && local < options.dutyCycle,
      }),
    );
  },
});

const BUILTIN_DEFINITIONS: readonly ParticleProcedureDefinition[] = [
  translate,
  orderedDither,
  oscillate,
  noiseDisplace,
  visibilityPulse,
];

export const BUILTIN_PROCEDURES = BUILTIN_DEFINITIONS;

export function getBuiltinProcedure(
  name: string,
): ParticleProcedureDefinition | undefined {
  return BUILTIN_PROCEDURES.find((definition) => definition.name === name);
}
