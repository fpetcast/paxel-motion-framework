import { describe, expect, it } from 'vitest';
import { ModRegistry } from './registry';

describe('ModRegistry', () => {
  it('registers the implemented built-in mods', () => {
    const registry = new ModRegistry();

    expect(registry.names()).toEqual([
      'plain',
      'palette',
      'lcd',
      'crt',
      'phosphor',
    ]);
    expect(registry.get('plain')?.name).toBe('plain');
    expect(registry.get('missing')).toBeUndefined();
  });
});
