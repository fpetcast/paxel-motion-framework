import { describe, expect, it } from 'vitest';
import { PhosphorCompanion } from './companion';
import { phosphorMod } from './index';
import { normalizePhosphorOptions } from './options';

describe('phosphor options', () => {
  it('normalizes defaults and clamps the ranges', () => {
    expect(normalizePhosphorOptions({})).toEqual({
      persistenceMs: 600,
      glow: 0.5,
      maxTrailParticles: 2048,
    });

    expect(normalizePhosphorOptions({
      persistenceMs: 10000,
      glow: 2,
      maxTrailParticles: 1,
    })).toEqual({
      persistenceMs: 5000,
      glow: 1,
      maxTrailParticles: 64,
    });
  });

  it('rejects non-finite values', () => {
    expect(() => normalizePhosphorOptions({
      persistenceMs: Number.NaN,
    })).toThrow();
    expect(() => normalizePhosphorOptions({
      maxTrailParticles: 'many',
    })).toThrow();
  });

  it('exposes the glow uniform and creates a companion', () => {
    expect(phosphorMod.uniforms({
      persistenceMs: 600,
      glow: 0.8,
      maxTrailParticles: 2048,
    }, {
      timeSeconds: 0,
      resolution: { x: 1, y: 1 },
    })).toEqual([
      { name: 'u_glow', type: '1f', value: 0.8 },
    ]);

    expect(phosphorMod.createCompanion?.({
      persistenceMs: 600,
      glow: 0.8,
      maxTrailParticles: 2048,
    })).toBeInstanceOf(PhosphorCompanion);
  });
});
