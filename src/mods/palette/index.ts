import { defineMod } from "../definition";
import { instancedVertex } from "../shaders/instanced";
import { parseColorRGBA } from "../../utils/webgl";
import { MAX_PALETTE_COLORS, PALETTES } from "./palettes";
import { normalizePaletteOptions } from "./options";

export const PALETTE_SHADER = {
  vertex: instancedVertex,
  fragment: `#version 300 es
    precision highp float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform vec4 u_palette[${MAX_PALETTE_COLORS}];
    uniform float u_palette_size;
    uniform float u_dithering;

    out vec4 outColor;

    float bayer4(vec2 position) {
      int x = int(mod(position.x, 4.0));
      int y = int(mod(position.y, 4.0));
      float matrix[16] = float[16](
         0.0,  8.0,  2.0, 10.0,
        12.0,  4.0, 14.0,  6.0,
         3.0, 11.0,  1.0,  9.0,
        15.0,  7.0, 13.0,  5.0
      );
      return matrix[x + y * 4] / 16.0;
    }

    void main() {
      float offset = (bayer4(gl_FragCoord.xy) - 0.5) * u_dithering * 0.12;
      vec3 target = clamp(v_color.rgb + offset, 0.0, 1.0);
      vec3 best = u_palette[0].rgb;
      float bestDistance = 1e9;

      for (int i = 0; i < ${MAX_PALETTE_COLORS}; i++) {
        if (float(i) >= u_palette_size) {
          break;
        }

        vec3 candidate = u_palette[i].rgb;
        vec3 delta = target - candidate;
        float distance = dot(delta, delta);

        if (distance < bestDistance) {
          bestDistance = distance;
          best = candidate;
        }
      }

      outColor = vec4(best, v_color.a * v_brightness);
    }
  `.trim(),
} as const;

export const paletteMod = defineMod({
  name: "palette",
  defaultOptions: {
    preset: "pico8",
    dithering: 0.5,
  },
  shaders: PALETTE_SHADER,
  normalizeOptions: normalizePaletteOptions,
  uniforms: (options) => {
    const colors = options.colors ?? PALETTES[options.preset];
    const paletteData = new Float32Array(MAX_PALETTE_COLORS * 4);

    colors.forEach((color, index) => {
      paletteData.set(parseColorRGBA(color), index * 4);
    });

    return [
      { name: "u_palette[0]", type: "4fv", value: paletteData },
      { name: "u_palette_size", type: "1f", value: colors.length },
      { name: "u_dithering", type: "1f", value: options.dithering },
    ];
  },
});
