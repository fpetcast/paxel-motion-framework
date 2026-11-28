import { instancedVertex } from "../shaders/instanced";

/**
 * Baseline mod shader. It preserves the pre-mod look while using the
 * Phase 2 instance contract: per-particle size and brightness.
 */
export const plainShader = {
  vertex: instancedVertex,
  fragment: `#version 300 es
    precision mediump float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    out vec4 outColor;

    void main() {
      outColor = v_color * v_brightness;
    }
  `.trim(),
} as const;
