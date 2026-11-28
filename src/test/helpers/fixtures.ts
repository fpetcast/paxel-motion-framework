import { Layer } from '../../entities/layer';
import { PaxelParticle } from '../../entities/particle';

export function createParticle(
  x = 0,
  y = 0,
  size = 10,
  color = '#ffffff',
): PaxelParticle {
  return new PaxelParticle({
    position: { x, y },
    width: size,
    height: size,
    color,
  });
}

export function createLayer(name: string): Layer {
  return new Layer({
    name,
    particles: [],
    visible: true,
  });
}
