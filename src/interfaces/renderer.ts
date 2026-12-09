
import type { SimulationConfig } from "./simulation";

export type UpdatePaxelRendererConfig = Partial<Pick<PaxelRendererConfig, "canvas" | "grid" | "canExport">>;

export interface PaxelRendererConfig {
  init: boolean,
  canExport: boolean,
  grid: {
    rows: number,
    columns: number,
  }
  canvas: {
    width: number,
    height: number
  },
  defaultLayer: string;
  defaultColor?: string;
  simulation?: SimulationConfig;
}

/**
 * One pixel write in a renderer batch.
 *
 * Coordinates use the same grid convention as `putPixel(row, column, …)`;
 * integer values are expected. An omitted `color` falls back to the renderer
 * default draw color.
 */
export interface PixelWrite {
  row: number;
  column: number;
  color?: string;
}

const MOTION_RENDERER_MODES = [
  "static",
  "motion"
] as const;
export type PaxelRendererMode = typeof MOTION_RENDERER_MODES[number];