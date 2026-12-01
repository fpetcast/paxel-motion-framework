import type { PhosphorModOptions } from "../../interfaces/mods";
import { integerOption, numberOption } from "../options";

export function normalizePhosphorOptions(
  input: Readonly<Record<string, unknown>>,
): PhosphorModOptions {
  return {
    persistenceMs: numberOption(
      input.persistenceMs,
      600,
      50,
      5000,
      "persistenceMs",
    ),
    glow: numberOption(input.glow, 0.5, 0, 1, "glow"),
    maxTrailParticles: integerOption(
      input.maxTrailParticles,
      2048,
      64,
      16384,
      "maxTrailParticles",
    ),
  };
}
