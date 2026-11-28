import type { CrtModOptions } from "../../interfaces/mods";
import { numberOption } from "../options";

export function normalizeCrtOptions(
  input: Readonly<Record<string, unknown>>,
): CrtModOptions {
  return {
    scanlines: numberOption(input.scanlines, 0.35, 0, 1, "scanlines"),
    vignette: numberOption(input.vignette, 0.25, 0, 1, "vignette"),
    flicker: numberOption(input.flicker, 0.05, 0, 1, "flicker"),
    curvature: numberOption(input.curvature, 0, 0, 0.5, "curvature"),
  };
}
