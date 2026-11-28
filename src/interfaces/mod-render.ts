import type { ModName } from "./mods";
import type { MotionVector2 } from "./particle";

export interface ModFrame {
  timeSeconds: number;
  resolution: MotionVector2;
}

export type ModUniform =
  | { name: string; type: "1f"; value: number }
  | { name: string; type: "2f" | "3f" | "4f"; value: readonly number[] }
  | { name: string; type: "4fv"; value: Float32Array };

export interface ModShaders {
  vertex: string;
  fragment: string;
}

/** The GPU-facing part of a mod; options and companions stay out of this seam. */
export interface ModRenderDefinition {
  name: ModName;
  shaders: ModShaders;
  uniforms(
    options: Readonly<Record<string, unknown>>,
    frame: ModFrame,
  ): readonly ModUniform[];
  blend?: boolean;
}

/** The active render selection handed to the graphics API on every draw. */
export interface ModRenderSelection {
  definition: ModRenderDefinition;
  options: Readonly<Record<string, unknown>>;
}
