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

  it('clamps brightness and restores the original value', () => {
    const particle = createParticle(0, 0, 10, '#ffffff', 0.4);

    expect(particle.brightness).toBe(0.4);

    particle.setBrightness(2);
    expect(particle.brightness).toBe(1);

    particle.setBrightness(-1);
    expect(particle.brightness).toBe(0);

    particle.setBrightness(Number.NaN);
    expect(particle.brightness).toBe(0);

    particle.restoreOriginalBrightness();
    expect(particle.brightness).toBe(0.4);
  });

  it('updates its size', () => {
    const particle = createParticle(0, 0, 4);

    particle.setSize(8, 12);

    expect(particle.size).toEqual({ x: 8, y: 12 });
  });

  it('stores and parses hex and rgb colors', () => {
    const particle = createParticle(0, 0, 10, '#ff0000');

    expect(particle.getColor()).toBe('#ff0000');
    expect(particle.getParsedColor()).toEqual(new Float32Array([1, 0, 0, 1]));

    particle.setColor('rgb(0, 255, 0)');

    expect(particle.getParsedColor()).toEqual(new Float32Array([0, 1, 0, 1]));
  });
});
