import { defineMod } from "../definition";
import { instancedVertex } from "../shaders/instanced";
import { normalizeLcdOptions } from "./options";

export const LCD_SHADER = {
  vertex: instancedVertex,
  fragment: `#version 300 es
    precision mediump float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform float u_gap;

    out vec4 outColor;

    void main() {
      float column = floor(v_uv.x * 3.0);
      float local = fract(v_uv.x * 3.0);
      float gap = clamp(u_gap, 0.0, 0.45) * 0.5;
      float inside = step(gap, local) * step(local, 1.0 - gap);

      vec3 mask = vec3(
        step(0.5, column) * step(column, 1.5),
        step(1.5, column) * step(column, 2.5),
        step(2.5, column)
      );

      vec3 rgb = v_color.rgb * mask * inside;
      outColor = vec4(rgb, v_color.a * v_brightness);
    }
  `.trim(),
} as const;

export const lcdMod = defineMod({
  name: "lcd",
  defaultOptions: {
    gap: 0.18,
  },
  shaders: LCD_SHADER,
  normalizeOptions: normalizeLcdOptions,
  uniforms: (options) => [
    { name: "u_gap", type: "1f", value: options.gap },
  ],
});
