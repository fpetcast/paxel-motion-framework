import { describe, expect, it, vi } from 'vitest';
import { installFrameClock } from '../test/helpers/frame-clock';
import { createParticle } from '../test/helpers/fixtures';
import { createSimulation } from '../test/helpers/simulation';
import type { ModCompanion } from '../interfaces/simulation';

function createCompanion() {
  const particle = createParticle(50, 50);

  const companion: ModCompanion = {
    update: vi.fn(),
    configure: vi.fn(),
    reset: vi.fn(),
    deactivate: vi.fn(),
    forgetLayer: vi.fn(),
    getRenderParticles: () => [particle],
  };

  return { companion, particle };
}

describe('Simulation mod runtime', () => {
  it('tracks active playback time and freezes it while stopped', () => {
    const clock = installFrameClock();
    const { simulation } = createSimulation({ config: { targetFPS: 10 } });

    expect(simulation.playbackTimeSeconds).toBe(0);

    simulation.start();
    clock.advance(100);
    expect(simulation.playbackTimeSeconds).toBeCloseTo(0.1);

    simulation.stop();
    clock.advance(500);
    expect(simulation.playbackTimeSeconds).toBeCloseTo(0.1);

    simulation.start();
    clock.advance(100);
    expect(simulation.playbackTimeSeconds).toBeCloseTo(0.2);

    simulation.reset();
    expect(simulation.playbackTimeSeconds).toBe(0);
  });

  it('clamps playback time like the simulation delta', () => {
    const clock = installFrameClock();
    const { simulation } = createSimulation({ config: { targetFPS: 10 } });

    simulation.start();
    clock.advance(5000);

    expect(simulation.playbackTimeSeconds).toBeCloseTo(0.2);
  });

  it('updates the companion once per fixed step with dt and layers', () => {
    const clock = installFrameClock();
    const { simulation, layers } = createSimulation({ config: { targetFPS: 10 } });
    const { companion } = createCompanion();

    simulation.setModCompanion(companion);
    simulation.start();
    clock.advance(100);

    expect(companion.update).toHaveBeenCalledTimes(1);
    expect(companion.update).toHaveBeenCalledWith(0.1, layers);
  });

  it('configures, resets and deactivates the companion', () => {
    const { simulation, layers } = createSimulation();
    const first = createCompanion();
    const second = createCompanion();
    const layer = layers.create('main');

    simulation.setModCompanion(first.companion);
    simulation.configureModCompanion({ level: 2 });
    expect(first.companion.configure).toHaveBeenCalledWith({ level: 2 });

    simulation.reset();
    expect(first.companion.reset).toHaveBeenCalledWith(layers);

    simulation.forgetLayer(layer);
    expect(first.companion.forgetLayer).toHaveBeenCalledWith(layer);

    simulation.setModCompanion(second.companion);
    expect(first.companion.deactivate).toHaveBeenCalledWith(layers);
  });

  it('exposes render-only companion particles', () => {
    const { simulation } = createSimulation();
    const { companion, particle } = createCompanion();

    expect(simulation.modRenderParticles).toEqual([]);

    simulation.setModCompanion(companion);

    expect(simulation.modRenderParticles).toEqual([particle]);
  });
});
