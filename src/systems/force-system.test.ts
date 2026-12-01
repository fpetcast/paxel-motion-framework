import { describe, expect, it } from 'vitest';
import { ForceSystem } from './force-system';
import { PaxelParticle } from '../entities/particle';
import { createLayer, createParticle } from '../test/helpers/fixtures';

describe('ForceSystem', () => {
  it('applies a registered force to a layer', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.addForceToLayer(layer, 'wind');

    expect(system.getLayerForcesResult(layer)).toEqual({ x: 1, y: 0 });
  });

  it('does not duplicate a force already applied to the layer', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.addForceToLayer(layer, 'wind');
    system.addForceToLayer(layer, 'wind');

    expect(system.getForcesOnLayer(layer)).toHaveLength(1);
    expect(system.getLayerForcesResult(layer)).toEqual({ x: 1, y: 0 });
  });

  it('updates an existing force in place, keeping layer references valid', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.addForceToLayer(layer, 'wind');
    system.upsertForce('wind', { x: 3, y: -1 });

    expect(system.getForceByName('wind')?.intensity).toEqual({ x: 3, y: -1 });
    expect(system.getLayerForcesResult(layer)).toEqual({ x: 3, y: -1 });
  });

  it('sums multiple forces on the same layer', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.upsertForce('gravity', { x: 0, y: 2 });
    system.addForceToLayer(layer, 'wind');
    system.addForceToLayer(layer, 'gravity');

    expect(system.getLayerForcesResult(layer)).toEqual({ x: 1, y: 2 });
  });

  it('ignores unknown force names when applying to a layer', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.addForceToLayer(layer, 'missing');

    expect(system.getForcesOnLayer(layer)).toHaveLength(0);
  });

  it('removes one force from a layer without touching the others', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.upsertForce('gravity', { x: 0, y: 2 });
    system.addForceToLayer(layer, 'wind');
    system.addForceToLayer(layer, 'gravity');

    system.removeForceFromLayer(layer, 'wind');

    expect(system.getLayerForcesResult(layer)).toEqual({ x: 0, y: 2 });
  });

  it('removes a force from every layer association', () => {
    const system = new ForceSystem();
    const first = createLayer('first');
    const second = createLayer('second');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.addForceToLayer(first, 'wind');
    system.addForceToLayer(second, 'wind');

    expect(system.removeForce('wind')).toBe(0);

    expect(system.getForcesOnLayer(first)).toHaveLength(0);
    expect(system.getForcesOnLayer(second)).toHaveLength(0);
    expect(system.getLayerForcesResult(first)).toEqual({ x: 0, y: 0 });
  });

  it('returns -1 when removing an unknown force', () => {
    const system = new ForceSystem();

    expect(system.removeForce('missing')).toBe(-1);
  });

  it('clears forces and layer associations', () => {
    const system = new ForceSystem();
    const layer = createLayer('main');

    system.upsertForce('wind', { x: 1, y: 0 });
    system.addForceToLayer(layer, 'wind');
    system.clear();

    expect(system.getForceByName('wind')).toBeUndefined();
    expect(system.getForcesOnLayer(layer)).toHaveLength(0);
  });

  it('converts grid units to pixels using the particle size', () => {
    const system = new ForceSystem();
    const particle = new PaxelParticle({
      position: { x: 10, y: 20 },
      width: 2,
      height: 3,
    });

    expect(system.applyForceToParticle({ x: 1, y: 2 }, particle)).toEqual({ x: 12, y: 26 });
  });

  it('moves a particle by the force intensity in pixels', () => {
    const system = new ForceSystem();
    const particle = createParticle(0, 0, 10);

    const next = system.applyForceToParticle({ x: 1, y: -1 }, particle);

    expect(next).toEqual({ x: 10, y: -10 });
  });
});
