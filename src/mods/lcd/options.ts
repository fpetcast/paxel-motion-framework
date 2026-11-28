import type { LcdModOptions } from "../../interfaces/mods";
import { numberOption } from "../options";

export function normalizeLcdOptions(
  input: Readonly<Record<string, unknown>>,
): LcdModOptions {
  return {
    gap: numberOption(input.gap, 0.18, 0, 0.45, "gap"),
  };
}
