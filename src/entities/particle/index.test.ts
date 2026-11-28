import { describe, expect, it } from 'vitest';
import { PaxelParticle } from './index';
import { createParticle } from '../../test/helpers/fixtures';

describe('PaxelParticle', () => {
  it('keeps the original position separate from the current one', () => {
    const particle = new PaxelParticle({
      position: { x: 10, y: 20 },
      width: 4,
      height: 4,
    });

    particle.setPosition(30, 40);

    expect(particle.position).toEqual({ x: 30, y: 40 });
    expect(particle.restoreOriginalPosition()).toEqual({ x: 10, y: 20 });
    expect(particle.position).toEqual({ x: 10, y: 20 });
  });

  it('exposes its size from width and height', () => {
    const particle = new PaxelParticle({
      position: { x: 0, y: 0 },
      width: 6,
      height: 8,
    });

    expect(particle.size).toEqual({ x: 6, y: 8 });
  });

  it('toggles freeze and visibility', () => {
    const particle = createParticle();

    expect(particle.isFreezed).toBe(false);
    expect(particle.visible).toBe(true);

    particle.setFreeze(true);
    particle.setVisible(false);

    expect(particle.isFreezed).toBe(true);
    expect(particle.visible).toBe(false);
  });

  it('stores and parses hex and rgb colors', () => {
    const particle = createParticle(0, 0, 10, '#ff0000');

    expect(particle.getColor()).toBe('#ff0000');
    expect(particle.getParsedColor()).toEqual(new Float32Array([1, 0, 0, 1]));

    particle.setColor('rgb(0, 255, 0)');

    expect(particle.getParsedColor()).toEqual(new Float32Array([0, 1, 0, 1]));
  });
});
