import { describe, expect, it } from 'vitest';
import { paletteMod } from './index';
import { MAX_PALETTE_COLORS, PALETTES } from './palettes';
import { normalizePaletteOptions } from './options';

describe('palette options', () => {
  it('normalizes defaults and clamps dithering', () => {
    expect(normalizePaletteOptions({})).toEqual({
      preset: 'pico8',
      dithering: 0.5,
    });
    expect(normalizePaletteOptions({ preset: 'pico8' })).toEqual({
      preset: 'pico8',
      dithering: 0.5,
    });
    expect(normalizePaletteOptions({ preset: 'cga', dithering: 4 }).dithering).toBe(1);
    expect(normalizePaletteOptions({ preset: 'cga', dithering: -1 }).dithering).toBe(0);
  });

  it('accepts 1 to 16 custom colors and rejects invalid palettes', () => {
    expect(normalizePaletteOptions({
      preset: 'gameboy',
      colors: ['#000000', 'rgb(255, 0, 0)'],
    }).colors).toEqual(['#000000', 'rgb(255, 0, 0)']);

    expect(() => normalizePaletteOptions({ preset: 'unknown' })).toThrow();
    expect(() => normalizePaletteOptions({ preset: 'pico8', colors: [] })).toThrow();
    expect(() => normalizePaletteOptions({
      preset: 'pico8',
      colors: Array(MAX_PALETTE_COLORS + 1).fill('#000000'),
    })).toThrow();
    expect(() => normalizePaletteOptions({
      preset: 'pico8',
      colors: ['not-a-color'],
    })).toThrow();
    expect(() => normalizePaletteOptions({
      preset: 'pico8',
      colors: 'not-an-array',
    })).toThrow();
  });

  it('builds palette uniforms from the preset or custom colors', () => {
    const uniforms = paletteMod.uniforms({
      preset: 'gameboy',
      dithering: 0.25,
    }, {
      timeSeconds: 0,
      resolution: { x: 1, y: 1 },
    });

    const palette = uniforms.find((uniform) => uniform.name === 'u_palette[0]');
    const size = uniforms.find((uniform) => uniform.name === 'u_palette_size');
    const dithering = uniforms.find((uniform) => uniform.name === 'u_dithering');

    expect(palette?.type).toBe('4fv');
    expect(palette?.value).toBeInstanceOf(Float32Array);
    expect((palette?.value as Float32Array)).toHaveLength(MAX_PALETTE_COLORS * 4);
    expect(size?.value).toBe(PALETTES.gameboy.length);
    expect(dithering?.value).toBe(0.25);
  });
});
