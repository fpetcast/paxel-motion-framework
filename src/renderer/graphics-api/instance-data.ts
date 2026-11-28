import type { PaxelParticle } from "../../entities/particle";

export interface InstanceData {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  brightnesses: Float32Array;
}

/**
 * Packs particles into the GPU instance contract:
 * position vec2, color vec4, size vec2, brightness float.
 */
export function createInstanceData(
  particles: readonly PaxelParticle[],
): InstanceData {
  const count = particles.length;

  const positions = new Float32Array(count * 2);
  const colors = new Float32Array(count * 4);
  const sizes = new Float32Array(count * 2);
  const brightnesses = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const particle = particles[i];
    const color = particle.getParsedColor();

    positions[i * 2] = particle.position.x;
    positions[i * 2 + 1] = particle.position.y;

    colors[i * 4] = color[0];
    colors[i * 4 + 1] = color[1];
    colors[i * 4 + 2] = color[2];
    colors[i * 4 + 3] = color[3];

    sizes[i * 2] = particle.size.x;
    sizes[i * 2 + 1] = particle.size.y;

    brightnesses[i] = particle.brightness;
  }

  return { positions, colors, sizes, brightnesses };
}
