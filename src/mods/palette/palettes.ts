import type { PalettePreset } from "../../interfaces/mods";

const GAMEBOY = [
  "#0f380f",
  "#306230",
  "#8bac0f",
  "#9bbc0f",
];

const PICO8 = [
  "#000000",
  "#1d2b53",
  "#7e2553",
  "#008751",
  "#ab5236",
  "#5f574f",
  "#c2c3c7",
  "#fff1e8",
  "#ff004d",
  "#ffa300",
  "#ffec27",
  "#00e436",
  "#29adff",
  "#83769c",
  "#ff77a8",
  "#ffccaa",
];

const CGA = [
  "#000000",
  "#0000aa",
  "#00aa00",
  "#00aaaa",
  "#aa0000",
  "#aa00aa",
  "#aa5500",
  "#aaaaaa",
  "#555555",
  "#5555ff",
  "#55ff55",
  "#55ffff",
  "#ff5555",
  "#ff55ff",
  "#ffff55",
  "#ffffff",
];

const MONO = [
  "#000000",
  "#ffffff",
];

export const PALETTES: Readonly<Record<PalettePreset, readonly string[]>> = {
  gameboy: GAMEBOY,
  pico8: PICO8,
  cga: CGA,
  mono: MONO,
};

export const MAX_PALETTE_COLORS = 16;
