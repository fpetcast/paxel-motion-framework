/** Built-in mod options. Public, but the registry remains internal in Phase 2. */

export type PalettePreset = "gameboy" | "pico8" | "cga" | "mono";

export type PlainModOptions = Record<string, never>;

export interface PaletteModOptions {
  preset: PalettePreset;
  colors?: string[];
  dithering: number;
}

export interface LcdModOptions {
  gap: number;
}

export interface CrtModOptions {
  scanlines: number;
  vignette: number;
  flicker: number;
  curvature: number;
}

export interface PhosphorModOptions {
  persistenceMs: number;
  glow: number;
  maxTrailParticles: number;
}

export interface ModOptionsMap {
  plain: PlainModOptions;
  palette: PaletteModOptions;
  lcd: LcdModOptions;
  crt: CrtModOptions;
  phosphor: PhosphorModOptions;
}

export type ModName = keyof ModOptionsMap;
export type ModOptions<K extends ModName> = Partial<ModOptionsMap[K]>;
