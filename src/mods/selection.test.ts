import { describe, expect, it, vi } from 'vitest';
import { ModSelection } from './selection';
import { ModRegistry } from './registry';
import { defineMod } from './definition';
import { plainMod } from './plain';

const paletteMod = defineMod({
  name: 'palette',
  defaultOptions: { level: 1 },
  shaders: { vertex: '', fragment: '' },
  normalizeOptions: (input) => {
    const options = input as { level?: unknown };

    if (typeof options.level !== 'number' || !Number.isFinite(options.level)) {
      throw new Error('level must be a number');
    }

    return { level: Math.min(5, Math.max(0, options.level)) };
  },
  uniforms: () => [],
});

describe('ModSelection', () => {
  it('starts on plain with its normalized defaults', () => {
    const mods = new ModSelection();

    expect(mods.active.name).toBe('plain');
    expect(mods.active.options).toEqual({});
  });

  it('starts a different mod from its defaults plus supplied options', () => {
    const registry = new ModRegistry([plainMod, paletteMod]);
    const mods = new ModSelection(registry);

    const selection = mods.prepare('palette', { level: 9 });

    expect(selection?.changed).toBe(true);
    expect(selection?.options).toEqual({ level: 5 });
  });

  it('merges options over the active options for the same mod', () => {
    const registry = new ModRegistry([plainMod, paletteMod]);
    const mods = new ModSelection(registry);
    const first = mods.prepare('palette', { level: 4 });

    expect(first).toBeDefined();
    mods.commit(first!);

    const second = mods.prepare('palette', { level: 2 });

    expect(second?.changed).toBe(false);
    expect(second?.options).toEqual({ level: 2 });
    mods.commit(second!);

    const third = mods.prepare('palette');

    expect(third?.options).toEqual({ level: 2 });
  });

  it('rejects unknown mods and invalid options', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const registry = new ModRegistry([plainMod, paletteMod]);
    const mods = new ModSelection(registry);

    expect(mods.prepare('missing')).toBeUndefined();
    expect(mods.prepare('palette', 'invalid')).toBeUndefined();
    expect(mods.prepare('palette', { level: 'invalid' })).toBeUndefined();
    expect(mods.active.name).toBe('plain');
  });
});
