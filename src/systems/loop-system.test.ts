import { describe, expect, it } from 'vitest';
import { LoopSystem } from './loop-system';
import { createLayer, createParticle } from '../test/helpers/fixtures';

describe('LoopSystem', () => {
  it('does not loop before the configured time', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });
    const layer = createLayer('main');
    const particle = createParticle(0, 0);
    layer.particles.push(particle);
    system.apply(layer);

    particle.setPosition(10, 10);
    system.update(50);

    expect(system.checkLoop()).toBe(false);
    expect(particle.position).toEqual({ x: 10, y: 10 });
  });

  it('restores registered layers when the timer expires', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });
    const layer = createLayer('main');
    const particle = createParticle(0, 0);
    layer.particles.push(particle);
    system.apply(layer);

    particle.setPosition(10, 10);
    particle.setFreeze(true);
    particle.setVisible(false);
    system.update(100);

    expect(system.checkLoop()).toBe(true);
    expect(particle.position).toEqual({ x: 0, y: 0 });
    expect(particle.isFreezed).toBe(false);
    expect(particle.visible).toBe(true);
  });

  it('leaves unregistered layers untouched', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });
    const layer = createLayer('main');
    const particle = createParticle(0, 0);
    layer.particles.push(particle);

    particle.setPosition(10, 10);
    system.update(100);

    expect(system.checkLoop()).toBe(true);
    expect(particle.position).toEqual({ x: 10, y: 10 });
  });

  it('restarts the countdown after looping', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });

    system.update(100);
    expect(system.checkLoop()).toBe(true);

    system.update(50);
    expect(system.checkLoop()).toBe(false);

    system.update(50);
    expect(system.checkLoop()).toBe(true);
  });

  it('uses a 2000 ms default period', () => {
    const system = new LoopSystem();

    system.update(1999);
    expect(system.checkLoop()).toBe(false);

    system.update(1);
    expect(system.checkLoop()).toBe(true);
  });

  it('falls back to the default for invalid constructor durations', () => {
    const system = new LoopSystem({ loopAfterMs: -10 });

    expect(system.loopAfterMs).toBe(2000);
    system.update(1999);
    expect(system.checkLoop()).toBe(false);
    system.update(1);
    expect(system.checkLoop()).toBe(true);
  });

  it('ignores invalid loop duration updates', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });

    system.setLoopAfter(0);
    system.setLoopAfter(Number.NaN);
    expect(system.loopAfterMs).toBe(100);
    system.update(100);
    expect(system.checkLoop()).toBe(true);
  });

  it('accepts a new loop duration', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });

    system.setLoopAfter(50);
    system.resetTimer();
    system.update(50);

    expect(system.checkLoop()).toBe(true);
  });

  it('restarts the timer without touching particles', () => {
    const system = new LoopSystem({ loopAfterMs: 100 });
    const layer = createLayer('main');
    const particle = createParticle(0, 0);
    layer.particles.push(particle);
    system.apply(layer);

    particle.setPosition(10, 10);
    system.update(100);
    system.resetTimer();

    expect(system.checkLoop()).toBe(false);
    expect(particle.position).toEqual({ x: 10, y: 10 });
  });
});
