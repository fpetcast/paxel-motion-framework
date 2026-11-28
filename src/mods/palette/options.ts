import type {
  PaletteModOptions,
  PalettePreset,
} from "../../interfaces/mods";
import { numberOption } from "../options";
import { MAX_PALETTE_COLORS, PALETTES } from "./palettes";

const PRESETS: readonly PalettePreset[] = ["gameboy", "pico8", "cga", "mono"];
const HEX_COLOR = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR =
  /^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*(?:,\s*([\d.]+%?)\s*)?\)$/;

function isColor(value: unknown): value is string {
  return typeof value === "string"
    && (HEX_COLOR.test(value.trim()) || RGB_COLOR.test(value.trim()));
}

export function normalizePaletteOptions(
  input: Readonly<Record<string, unknown>>,
): PaletteModOptions {
  const preset = (input.preset ?? "pico8") as PalettePreset;

  if (!PRESETS.includes(preset)) {
    throw new Error(`unknown palette preset: ${String(preset)}`);
  }

  const dithering = numberOption(input.dithering, 0.5, 0, 1, "dithering");
  let colors: string[] | undefined;

  if (input.colors !== undefined) {
    if (!Array.isArray(input.colors)) {
      throw new Error("colors must be an array");
    }

    if (input.colors.length < 1 || input.colors.length > MAX_PALETTE_COLORS) {
      throw new Error(`colors must contain 1 to ${MAX_PALETTE_COLORS} entries`);
    }

    colors = input.colors.map((color) => {
      if (!isColor(color)) {
        throw new Error(`invalid palette color: ${String(color)}`);
      }

      return color.trim();
    });
  }

  return {
    preset,
    dithering,
    ...(colors ? { colors } : {}),
  };
}

export { PALETTES, MAX_PALETTE_COLORS };
