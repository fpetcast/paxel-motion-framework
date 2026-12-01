import { describe, expect, it } from 'vitest';
import { lcdMod } from './index';
import { normalizeLcdOptions } from './options';

describe('lcd options', () => {
  it('normalizes and clamps the gap', () => {
    expect(normalizeLcdOptions({})).toEqual({ gap: 0.18 });
    expect(normalizeLcdOptions({ gap: 1 })).toEqual({ gap: 0.45 });
    expect(normalizeLcdOptions({ gap: -1 })).toEqual({ gap: 0 });
    expect(() => normalizeLcdOptions({ gap: Number.NaN })).toThrow();
  });

  it('exposes the gap uniform', () => {
    expect(lcdMod.uniforms({ gap: 0.2 }, {
      timeSeconds: 0,
      resolution: { x: 1, y: 1 },
    })).toEqual([
      { name: 'u_gap', type: '1f', value: 0.2 },
    ]);
  });
});
