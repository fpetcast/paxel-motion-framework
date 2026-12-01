import { describe, expect, it } from 'vitest';
import { crtMod } from './index';
import { normalizeCrtOptions } from './options';

describe('crt options', () => {
  it('normalizes defaults and clamps every option', () => {
    expect(normalizeCrtOptions({})).toEqual({
      scanlines: 0.35,
      vignette: 0.25,
      flicker: 0.05,
      curvature: 0,
    });

    expect(normalizeCrtOptions({
      scanlines: 2,
      vignette: -1,
      flicker: 2,
      curvature: 1,
    })).toEqual({
      scanlines: 1,
      vignette: 0,
      flicker: 1,
      curvature: 0.5,
    });
  });

  it('rejects non-finite values', () => {
    expect(() => normalizeCrtOptions({ scanlines: Number.NaN })).toThrow();
    expect(() => normalizeCrtOptions({ curvature: 'high' })).toThrow();
  });

  it('exposes the CRT uniforms', () => {
    expect(crtMod.uniforms({
      scanlines: 0.1,
      vignette: 0.2,
      flicker: 0.3,
      curvature: 0.4,
    }, {
      timeSeconds: 0,
      resolution: { x: 1, y: 1 },
    })).toEqual([
      { name: 'u_scanlines', type: '1f', value: 0.1 },
      { name: 'u_vignette', type: '1f', value: 0.2 },
      { name: 'u_flicker', type: '1f', value: 0.3 },
      { name: 'u_curvature', type: '1f', value: 0.4 },
    ]);
  });
});
