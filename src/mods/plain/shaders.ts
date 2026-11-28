/**
 * Baseline mod shader. It preserves the pre-mod look while using the
 * Phase 2 instance contract: per-particle size and brightness.
 */
export const plainShader = {
  vertex: `#version 300 es
    layout(location=0) in vec2 a_unit;
    layout(location=1) in vec2 a_offset;
    layout(location=2) in vec4 a_color;
    layout(location=3) in vec2 a_size;
    layout(location=4) in float a_brightness;

    uniform mat4 u_projection;
    out vec4 v_color;
    out float v_brightness;
    out vec2 v_uv;

    void main() {
      vec2 pos = a_offset + a_unit * a_size;
      gl_Position = u_projection * vec4(pos, 0.0, 1.0);
      v_color = a_color;
      v_brightness = a_brightness;
      v_uv = a_unit;
    }
  `.trim(),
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
