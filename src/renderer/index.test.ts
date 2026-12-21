import { describe, expect, it, vi } from 'vitest';
import { PaxelRenderer } from './index';
import { Simulation } from '../simulation/simulation';
import { GridController } from '../controllers/grid-controller';
import { LayersController } from '../controllers/layers-controller';
import { Layer } from '../entities/layer';
import type { PixelWrite } from '../interfaces/renderer';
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

type RendererHarness = {
  gridController: GridController;
  layersController: LayersController;
  defaultDrawColor: string;
};

const DEFAULT_DRAW_COLOR = '#000000';

function createRendererHarness(defaultDrawColor: string = DEFAULT_DRAW_COLOR) {
  const renderer = createRenderer();

  renderer.addLayer('main');
  renderer.addLayer('other');

  const harness = renderer as unknown as RendererHarness;
  const main = harness.layersController.getByName('main') as Layer;
  const other = harness.layersController.getByName('other') as Layer;
  const gridController = new GridController({ rows: 8, columns: 8, cellSize: 8 });

  gridController.setLayer(main);

  harness.gridController = gridController;
  // `defaultDrawColor` is only assigned from config inside `init()`, which the
  // headless harness never calls, so the fallback path is set explicitly here.
  harness.defaultDrawColor = defaultDrawColor;

  return { renderer, main, other };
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

    expect(renderer.setLoopDuration(2)).toBe(true);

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

describe('PaxelRenderer batch pixel writes', () => {
  it('writes every position and redraws once', () => {
    const { renderer, main } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');
    const batch: PixelWrite[] = [
      { row: 0, column: 1, color: '#ff0000' },
      { row: 2, column: 3, color: '#00ff00' },
      { row: 4, column: 5, color: '#0000ff' },
    ];

    renderer.putPixels(batch);

    expect(drawSpy).toHaveBeenCalledTimes(1);
    expect(main.particles).toHaveLength(3);
    expect(main.particles.map((particle) => particle.getColor())).toEqual([
      '#ff0000',
      '#00ff00',
      '#0000ff',
    ]);
  });

  it('matches putPixel positions, sizes and colors', () => {
    const { renderer, main } = createRendererHarness();

    renderer.putPixels([{ row: 2, column: 3, color: '#abcdef' }]);

    const [particle] = main.particles;
    expect(particle.position).toEqual({ x: 24, y: 16 });
    expect(particle.size).toEqual({ x: 8, y: 8 });
    expect(particle.getColor()).toBe('#abcdef');
  });

  it('keeps the last color for a repeated integer coordinate', () => {
    const { renderer, main } = createRendererHarness();

    renderer.putPixels([
      { row: 1, column: 1, color: '#111111' },
      { row: 1, column: 1, color: '#222222' },
    ]);

    expect(main.particles).toHaveLength(1);
    expect(main.particles[0].getColor()).toBe('#222222');
  });

  it('selects the requested layer before writing and keeps it active', () => {
    const { renderer, main, other } = createRendererHarness();

    renderer.putPixels([{ row: 0, column: 0, color: '#ffffff' }], 'other');

    expect(main.particles).toHaveLength(0);
    expect(other.particles).toHaveLength(1);
    expect(renderer.getActiveLayer()).toBe('other');
  });

  it('writes an unknown or empty target layer to the current layer', () => {
    const { renderer, main, other } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');

    renderer.putPixels([{ row: 0, column: 0, color: '#ffffff' }], 'missing');
    renderer.putPixels([{ row: 1, column: 1, color: '#ffffff' }], '');

    expect(main.particles).toHaveLength(2);
    expect(other.particles).toHaveLength(0);
    expect(drawSpy).toHaveBeenCalledTimes(2);
  });

  it('rejects non-integer coordinates before mutating the layer', () => {
    const { renderer, main, other } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');

    expect(() => renderer.putPixels([
      { row: 0, column: 0, color: '#ffffff' },
      { row: 0.5, column: 1, color: '#ffffff' },
    ], 'other')).toThrow('integer row and column');

    expect(main.particles).toHaveLength(0);
    expect(other.particles).toHaveLength(0);
    expect(renderer.getActiveLayer()).toBe('main');
    expect(drawSpy).not.toHaveBeenCalled();
  });

  it('falls back to the default draw color', () => {
    const { renderer, main } = createRendererHarness('#123456');

    renderer.putPixels([{ row: 3, column: 3 }]);

    expect(main.particles[0].getColor()).toBe('#123456');
  });

  it('does nothing for an empty batch', () => {
    const { renderer } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');

    renderer.putPixels([]);
    renderer.putPixels([], 'other');

    expect(drawSpy).not.toHaveBeenCalled();
    expect(renderer.getActiveLayer()).toBe('main');
  });

  it('redraws once when a batch only updates existing positions', () => {
    const { renderer, main } = createRendererHarness();
    renderer.putPixels([{ row: 0, column: 0, color: '#111111' }]);
    const drawSpy = vi.spyOn(renderer, 'draw');

    renderer.putPixels([
      { row: 0, column: 0, color: '#222222' },
      { row: 1, column: 0, color: '#333333' },
    ]);

    expect(drawSpy).toHaveBeenCalledTimes(1);
    expect(main.particles).toHaveLength(2);
    expect(main.particles[0].getColor()).toBe('#222222');
  });
});

describe('PaxelRenderer batch pixel writes before init', () => {
  it('ignores an empty batch without a grid', () => {
    const renderer = createRenderer();
    const drawSpy = vi.spyOn(renderer, 'draw');

    expect(() => renderer.putPixels([])).not.toThrow();
    expect(() => renderer.putPixels([], 'main')).not.toThrow();
    expect(drawSpy).not.toHaveBeenCalled();
  });

  it('throws for a non-empty batch without a grid', () => {
    const renderer = createRenderer();

    expect(() => renderer.putPixels([{ row: 0, column: 0 }])).toThrow(TypeError);
  });

  it('rejects invalid coordinates before grid initialization', () => {
    const renderer = createRenderer();

    expect(() => renderer.putPixels([{ row: 0.25, column: 0 }])).toThrow('integer row and column');
  });
});

describe('PaxelRenderer procedures, ordering and empty layers', () => {
  it('applies a valid procedure chain and rejects missing layers/invalid chains', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { renderer, main } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');

    expect(renderer.setLayerProcedures('main', [
      { name: 'translate', options: { x: 1, y: 0 } },
      { name: 'oscillate', options: { amplitudeY: 1 } },
      { name: 'noise-displace' },
    ])).toBe(true);
    expect(renderer.setLayerProcedures('missing', [])).toBe(false);
    expect(renderer.setLayerProcedures('main', [{ name: 'missing', options: {} }] as never)).toBe(false);
    expect(drawSpy).toHaveBeenCalledTimes(1);
    expect(main.particles).toHaveLength(0);
  });

  it('delegates deterministic manual frame rendering', () => {
    const { renderer } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');

    expect(renderer.renderFrame(0)).toBe(true);
    expect(drawSpy).toHaveBeenCalledTimes(1);
    expect(renderer.renderFrame(1)).toBe(true);
    expect(drawSpy).toHaveBeenCalledTimes(2);
  });

  it('redraws after reordering layers', () => {
    const { renderer } = createRendererHarness();
    const drawSpy = vi.spyOn(renderer, 'draw');

    renderer.changeLayerOrder('other', 0);

    expect(renderer.getLayers()).toEqual(['other', 'main']);
    expect(drawSpy).toHaveBeenCalledTimes(1);
  });

  it('keeps an empty active layer safe after deleting the final layer', () => {
    const { renderer } = createRendererHarness();

    renderer.removeLayerByName('main');
    expect(renderer.removeLayerByName('other')).toBe(0);
    expect(renderer.getLayers()).toEqual([]);
    expect(renderer.getActiveLayer()).toBe('');
    expect(() => renderer.putPixels([{ row: 0, column: 0 }])).toThrow('No active layer');
  });

  it('rejects invalid loop durations without changing the previous duration', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { renderer } = createRendererHarness();
    const loopSpy = vi.spyOn(LoopSystem.prototype, 'setLoopAfter');

    expect(renderer.setLoopDuration(0)).toBe(false);
    expect(renderer.setLoopDuration(Number.NaN)).toBe(false);

    expect(loopSpy).not.toHaveBeenCalled();
  });
});
