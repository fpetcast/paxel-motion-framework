import { describe, expect, it } from 'vitest';
import { PaxelParticle } from '../../entities/particle';
import { createInstanceData } from './instance-data';

function particle(
  x: number,
  y: number,
  width: number,
  height: number,
  color = '#ffffff',
  brightness = 1,
) {
  return new PaxelParticle({
    position: { x, y },
    width,
    height,
    color,
    brightness,
  });
}

describe('createInstanceData', () => {
  it('packs position, color, size and brightness by particle', () => {
    const data = createInstanceData([
      particle(10, 20, 4, 6, '#ff000080', 0.25),
      particle(30, 40, 8, 2, '#00ff00'),
    ]);

    expect([...data.positions]).toEqual([10, 20, 30, 40]);
    expect([...data.sizes]).toEqual([4, 6, 8, 2]);
    expect([...data.brightnesses]).toEqual([0.25, 1]);

    expect(data.colors[0]).toBe(1);
    expect(data.colors[1]).toBe(0);
    expect(data.colors[2]).toBe(0);
    expect(data.colors[3]).toBeCloseTo(128 / 255);
    expect([...data.colors.slice(4)]).toEqual([0, 1, 0, 1]);
  });

  it('returns correctly sized empty arrays', () => {
    const data = createInstanceData([]);

    expect(data.positions).toHaveLength(0);
    expect(data.colors).toHaveLength(0);
    expect(data.sizes).toHaveLength(0);
    expect(data.brightnesses).toHaveLength(0);
  });
});
