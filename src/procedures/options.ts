import { integerOption, numberOption } from "../mods/options";
import type {
  TranslateProcedureSpec,
  OrderedDitherProcedureSpec,
  OscillateProcedureSpec,
  NoiseDisplaceProcedureSpec,
  VisibilityPulseProcedureSpec,
} from "../interfaces/procedures";
import { PROCEDURE_SPEEDS, PROCEDURE_UPDATES } from "./definition";

const COLOR = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR =
  /^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/;

export function optionsRecord(input: unknown, name: string): Record<string, unknown> {
  if (input === undefined) {
    return {};
  }

  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new Error(`${name} options must be an object`);
  }

  return input as Record<string, unknown>;
}

export function booleanOption(
  value: unknown,
  fallback: boolean,
  name: string,
): boolean {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "boolean") {
    throw new Error(`${name} must be a boolean`);
  }

  return value;
}

export function choiceOption<T extends number>(
  value: unknown,
  fallback: T,
  choices: readonly T[],
  name: string,
): T {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "number" || !choices.includes(value as T)) {
    throw new Error(`${name} must be one of ${choices.join(", ")}`);
  }

  return value as T;
}

function isColor(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (COLOR.test(value.trim()) || RGB_COLOR.test(value.trim()))
  );
}

export function normalizeTranslateOptions(
  input: unknown,
): TranslateProcedureSpec["options"] {
  const values = optionsRecord(input, "translate");

  return {
    x: integerOption(values.x, 0, -128, 128, "translate.x"),
    y: integerOption(values.y, 0, -128, 128, "translate.y"),
  };
}

export function normalizeOrderedDitherOptions(
  input: unknown,
): OrderedDitherProcedureSpec["options"] {
  const values = optionsRecord(input, "ordered-dither");
  const rawPalette = values.palette === undefined
    ? ["#000000", "#ffffff"]
    : values.palette;

  if (!Array.isArray(rawPalette) || rawPalette.length < 2 || rawPalette.length > 16) {
    throw new Error("ordered-dither.palette must contain 2 to 16 colors");
  }

  const palette = rawPalette.map((color) => {
    if (!isColor(color)) {
      throw new Error(`invalid ordered-dither palette color: ${String(color)}`);
    }

    return color.trim();
  });

  const matrix = values.matrix ?? "bayer4";

  if (matrix !== "bayer4") {
    throw new Error("ordered-dither.matrix must be bayer4");
  }

  return {
    palette,
    matrix,
    strength: numberOption(values.strength, 0.5, 0, 1, "ordered-dither.strength"),
    contrast: numberOption(values.contrast, 0, -1, 1, "ordered-dither.contrast"),
    brightness: numberOption(values.brightness, 0, -1, 1, "ordered-dither.brightness"),
    alphaThreshold: numberOption(
      values.alphaThreshold,
      0.5,
      0,
      1,
      "ordered-dither.alphaThreshold",
    ),
  };
}

export function normalizeOscillateOptions(
  input: unknown,
): OscillateProcedureSpec["options"] {
  const values = optionsRecord(input, "oscillate");

  return {
    amplitudeX: numberOption(values.amplitudeX, 0, 0, 16, "oscillate.amplitudeX"),
    amplitudeY: numberOption(values.amplitudeY, 0, 0, 16, "oscillate.amplitudeY"),
    spatialPhaseX: numberOption(
      values.spatialPhaseX,
      0,
      -8,
      8,
      "oscillate.spatialPhaseX",
    ),
    spatialPhaseY: numberOption(
      values.spatialPhaseY,
      0,
      -8,
      8,
      "oscillate.spatialPhaseY",
    ),
    cyclesPerLoop: choiceOption(
      values.cyclesPerLoop,
      2,
      PROCEDURE_SPEEDS,
      "oscillate.cyclesPerLoop",
    ),
    phase: numberOption(values.phase, 0, 0, 1, "oscillate.phase"),
    snapToGrid: booleanOption(values.snapToGrid, true, "oscillate.snapToGrid"),
  };
}

export function normalizeNoiseDisplaceOptions(
  input: unknown,
): NoiseDisplaceProcedureSpec["options"] {
  const values = optionsRecord(input, "noise-displace");

  return {
    amplitude: numberOption(values.amplitude, 0, 0, 16, "noise-displace.amplitude"),
    updatesPerLoop: choiceOption(
      values.updatesPerLoop,
      16,
      PROCEDURE_UPDATES,
      "noise-displace.updatesPerLoop",
    ),
    seed: integerOption(values.seed, 0, 0, 4_294_967_295, "noise-displace.seed"),
    phase: numberOption(values.phase, 0, 0, 1, "noise-displace.phase"),
    snapToGrid: booleanOption(values.snapToGrid, true, "noise-displace.snapToGrid"),
  };
}

export function normalizeVisibilityPulseOptions(
  input: unknown,
): VisibilityPulseProcedureSpec["options"] {
  const values = optionsRecord(input, "visibility-pulse");

  return {
    cyclesPerLoop: choiceOption(
      values.cyclesPerLoop,
      2,
      PROCEDURE_SPEEDS,
      "visibility-pulse.cyclesPerLoop",
    ),
    dutyCycle: numberOption(values.dutyCycle, 0.5, 0.05, 0.95, "visibility-pulse.dutyCycle"),
    phase: numberOption(values.phase, 0, 0, 1, "visibility-pulse.phase"),
  };
}
