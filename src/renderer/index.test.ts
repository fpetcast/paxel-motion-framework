import { describe, expect, it, vi } from 'vitest';
import { PaxelRenderer } from './index';
import { Simulation } from '../simulation/simulation';
import { SystemAbstract } from '../systems/system.abstract';
import { ForceSystem } from '../systems/force-system';
import { LoopSystem } from '../systems/loop-system';
import { CollisionSystem } from '../systems/collision-system';
import { createCanvas } from '../test/helpers/canvas';
import { installFrameClock } from '../test/helpers/frame-clock';
import type { ModName } from '../interfaces/mods';

function createRenderer() {
  return new PaxelRenderer(createCanvas(64, 64), {
    init: false,
    canExport: false,
    canvas: { width: 64, height: 64 },
    grid: { rows: 8, columns: 8 },
    defaultLayer: 'main',
  });
}

describe('PaxelRenderer shell', () => {
  it('registers a new layer on every system', () => {
    const renderer = createRenderer();
    const applySpy = vi.spyOn(SystemAbstract.prototype, 'apply');

    renderer.addLayer('extra');

    expect(applySpy).toHaveBeenCalledTimes(3);
    expect(applySpy.mock.contexts[0]).toBeInstanceOf(ForceSystem);
    expect(applySpy.mock.contexts[1]).toBeInstanceOf(LoopSystem);
    expect(applySpy.mock.contexts[2]).toBeInstanceOf(CollisionSystem);
  });

  it('exposes the layer list', () => {
    const renderer = createRenderer();

    renderer.addLayer('main');
    renderer.addLayer('extra');

    expect(renderer.getLayers()).toEqual(['main', 'extra']);
  });

  it('delegates playback to the simulation', () => {
    const renderer = createRenderer();
    const startSpy = vi.spyOn(Simulation.prototype, 'start').mockImplementation(() => {});
    const stopSpy = vi.spyOn(Simulation.prototype, 'stop').mockImplementation(() => {});
    const resetSpy = vi.spyOn(Simulation.prototype, 'reset').mockImplementation(() => {});

    renderer.start();
    renderer.stop();
    renderer.reset();

    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });

  it('delegates forces to the force system', () => {
    const renderer = createRenderer();
    renderer.addLayer('main');

    const upsertSpy = vi.spyOn(ForceSystem.prototype, 'upsertForce');
    renderer.createForce('wind', { x: 1, y: 0 });

    expect(upsertSpy).toHaveBeenCalledWith('wind', { x: 1, y: 0 });

    const applySpy = vi.spyOn(SystemAbstract.prototype, 'apply');
    renderer.applyForce('main');

    expect(applySpy).toHaveBeenCalledTimes(1);
    expect(applySpy.mock.contexts[0]).toBeInstanceOf(ForceSystem);
    expect(applySpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'main' }), true);
  });

  it('converts loop seconds to milliseconds', () => {
    const renderer = createRenderer();
    const loopSpy = vi.spyOn(LoopSystem.prototype, 'setLoopAfter');

    renderer.setLoopDuration(2);

    expect(loopSpy).toHaveBeenCalledWith(2000);
  });

  it('delegates FPS to the simulation', () => {
    const renderer = createRenderer();
    const fpsSpy = vi.spyOn(Simulation.prototype, 'setFPS');

    renderer.setFPS(30);

    expect(fpsSpy).toHaveBeenCalledWith(30);
  });

  it('warns when FPS is above the cap', () => {
    const renderer = createRenderer();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderer.setFPS(120);

    expect(warn).toHaveBeenCalled();
  });

  it('forgets a removed layer', () => {
    const renderer = createRenderer();
    renderer.addLayer('main');
    renderer.addLayer('extra');
    const forgetSpy = vi.spyOn(Simulation.prototype, 'forgetLayer');

    expect(renderer.removeLayerByName('extra')).toBe(1);

    expect(forgetSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'extra' }));
    expect(renderer.getLayers()).toEqual(['main']);
  });

  it('can start and stop before init without touching graphics', () => {
    const clock = installFrameClock();
    const renderer = createRenderer();

    renderer.start();
    expect(clock.pendingFrames).toBe(1);

    renderer.stop();
    expect(clock.pendingFrames).toBe(0);
  });

  it('can reset before init', () => {
    const renderer = createRenderer();

    expect(() => renderer.reset()).not.toThrow();
  });

  it('selects the default mod before init and configures its companion slot', () => {
    const renderer = createRenderer();
    const configureSpy = vi.spyOn(Simulation.prototype, 'configureModCompanion');

    expect(renderer.setMod('plain')).toBe(true);

    expect(configureSpy).toHaveBeenCalledWith({});
  });

  it('rejects an unknown mod without changing the active one', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const renderer = createRenderer();

    expect(renderer.setMod('missing' as ModName)).toBe(false);
  });

  it('selects a different mod before init and installs its companion slot', () => {
    const renderer = createRenderer();
    const companionSpy = vi.spyOn(Simulation.prototype, 'setModCompanion');

    expect(renderer.setMod('palette', { preset: 'cga' })).toBe(true);

    expect(companionSpy).toHaveBeenCalledWith(null);
  });

  it('installs and reconfigures the phosphor companion', () => {
    const renderer = createRenderer();
    const companionSpy = vi.spyOn(Simulation.prototype, 'setModCompanion');
    const configureSpy = vi.spyOn(Simulation.prototype, 'configureModCompanion');

    expect(renderer.setMod('phosphor')).toBe(true);
    expect(companionSpy).toHaveBeenCalledWith(expect.anything());

    expect(renderer.setMod('phosphor', { glow: 0.8 })).toBe(true);
    expect(configureSpy).toHaveBeenCalledWith({
      persistenceMs: 600,
      glow: 0.8,
      maxTrailParticles: 2048,
    });
  });
});
