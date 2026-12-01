import { defineMod } from "../definition";
import { instancedVertex } from "../shaders/instanced";
import { PhosphorCompanion } from "./companion";
import { normalizePhosphorOptions } from "./options";

export const PHOSPHOR_SHADER = {
  vertex: instancedVertex,
  fragment: `#version 300 es
    precision mediump float;

    in vec4 v_color;
    in float v_brightness;
    in vec2 v_uv;

    uniform float u_glow;

    out vec4 outColor;

    void main() {
      vec2 centered = v_uv * 2.0 - 1.0;
      float falloff = 1.0 - smoothstep(0.2, 1.0, length(centered));
      float glow = u_glow * falloff * v_brightness;
      vec3 rgb = v_color.rgb * (v_brightness + glow * 0.8);
      outColor = vec4(rgb, v_color.a * v_brightness);
    }
  `.trim(),
} as const;

export const phosphorMod = defineMod({
  name: "phosphor",
  defaultOptions: {
    persistenceMs: 600,
    glow: 0.5,
    maxTrailParticles: 2048,
  },
  shaders: PHOSPHOR_SHADER,
  blend: true,
  normalizeOptions: normalizePhosphorOptions,
  uniforms: (options) => [
    { name: "u_glow", type: "1f", value: options.glow },
  ],
  createCompanion: (options) => new PhosphorCompanion(options),
});
