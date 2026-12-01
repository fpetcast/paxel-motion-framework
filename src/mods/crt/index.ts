import { defineMod } from "../definition";
import { normalizeCrtOptions } from "./options";

export const CRT_SHADER = {
  vertex: `#version 300 es
    layout(location=0) in vec2 a_unit;
    layout(location=1) in vec2 a_offset;
    layout(location=2) in vec4 a_color;
    layout(location=3) in vec2 a_size;
    layout(location=4) in float a_brightness;

    uniform mat4 u_projection;
    uniform float u_curvature;

    out vec4 v_color;
    out float v_brightness;
    out vec2 v_uv;

    void main() {
      vec2 pos = a_offset + a_unit * a_size;
      vec4 clip = u_projection * vec4(pos, 0.0, 1.0);
      float radius = dot(clip.xy, clip.xy);
      clip.xy *= 1.0 + u_curvature * 0.25 * radius;
      gl_Position = clip;
      v_color = a_color;
      v_brightness = a_brightness;
      v_uv = a_unit;
    }
  `.trim(),
  fragment: `#version 300 es
    precision highp float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform vec2 u_resolution;
    uniform float u_time;
    uniform float u_scanlines;
    uniform float u_vignette;
    uniform float u_flicker;

    out vec4 outColor;

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution;
      vec2 centered = (uv - 0.5) * 2.0;
      float radius = clamp(dot(centered, centered) * 0.5, 0.0, 1.0);

      float scan = 1.0 - u_scanlines * 0.5
        * (0.5 + 0.5 * sin(uv.y * u_resolution.y * 3.14159265));
      float vignette = 1.0 - u_vignette * radius;
      float flicker = 1.0 - u_flicker * 0.5
        * (0.5 + 0.5 * sin(u_time * 50.0 + sin(u_time * 7.0) * 2.0));

      vec3 rgb = v_color.rgb * scan * vignette * flicker * v_brightness;
      outColor = vec4(rgb, v_color.a * v_brightness);
    }
  `.trim(),
} as const;

export const crtMod = defineMod({
  name: "crt",
  defaultOptions: {
    scanlines: 0.35,
    vignette: 0.25,
    flicker: 0.05,
    curvature: 0,
  },
  shaders: CRT_SHADER,
  normalizeOptions: normalizeCrtOptions,
  uniforms: (options) => [
    { name: "u_scanlines", type: "1f", value: options.scanlines },
    { name: "u_vignette", type: "1f", value: options.vignette },
    { name: "u_flicker", type: "1f", value: options.flicker },
    { name: "u_curvature", type: "1f", value: options.curvature },
  ],
});
