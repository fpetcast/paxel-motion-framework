import { describe, expect, it, vi } from 'vitest';
import { installFrameClock } from '../test/helpers/frame-clock';
import { createParticle } from '../test/helpers/fixtures';
import { createSimulation } from '../test/helpers/simulation';

function setupMovingParticle() {
  const { simulation, layers, canvas, onFrame } = createSimulation({
    config: { targetFPS: 10 },
  });
  const layer = layers.create('movers');
  const particle = createParticle(0, 0, 10);
  layer.particles.push(particle);

  simulation.forceSystem.upsertForce('wind', { x: 1, y: 0 });
  simulation.forceSystem.addForceToLayer(layer, 'wind');
  simulation.forceSystem.apply(layer);

  return { simulation, layers, canvas, onFrame, layer, particle };
}

describe('Simulation', () => {
  it('advances one fixed step per frame duration', () => {
    const clock = installFrameClock();
    const { simulation, particle } = setupMovingParticle();

    simulation.start();
    clock.advance(100);

    expect(particle.position).toEqual({ x: 10, y: 0 });
  });

  it('catches up multiple steps inside one frame', () => {
    const clock = installFrameClock();
    const { simulation, particle } = setupMovingParticle();

    simulation.start();
    clock.advance(200);

    expect(particle.position).toEqual({ x: 20, y: 0 });
  });

  it('clamps a long frame to 200 ms of simulated time', () => {
    const clock = installFrameClock();
    const { simulation, particle } = setupMovingParticle();

    simulation.start();
    clock.advance(5000);

    expect(particle.position).toEqual({ x: 20, y: 0 });
  });

  it('repaints once per frame while running', () => {
    const clock = installFrameClock();
    const { simulation, onFrame } = setupMovingParticle();

    simulation.start();
    expect(onFrame).toHaveBeenCalledTimes(1);

    clock.advance(100);
    expect(onFrame).toHaveBeenCalledTimes(2);

    clock.advance(100);
    expect(onFrame).toHaveBeenCalledTimes(3);
  });

  it('stops scheduling frames when stopped', () => {
    const clock = installFrameClock();
    const { simulation, particle, onFrame } = setupMovingParticle();

    simulation.start();
    simulation.stop();

    expect(simulation.isRunning).toBe(false);
    expect(clock.pendingFrames).toBe(0);

    clock.advance(100);

    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(particle.position).toEqual({ x: 0, y: 0 });
  });

  it('is idempotent on start and stop', () => {
    installFrameClock();
    const { simulation, onFrame } = setupMovingParticle();

    simulation.start();
    simulation.start();
    simulation.stop();
    simulation.stop();

    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(simulation.isRunning).toBe(false);
  });

  it('does not step layers that are not visible', () => {
    const clock = installFrameClock();
    const { simulation, layer, particle } = setupMovingParticle();

    layer.visible = false;

    simulation.start();
    clock.advance(100);

    expect(particle.position).toEqual({ x: 0, y: 0 });
  });

  it('applies a new FPS within the cap', () => {
    const clock = installFrameClock();
    const { simulation, particle } = setupMovingParticle();

    simulation.setFPS(10);
    simulation.start();
    clock.advance(100);

    expect(particle.position).toEqual({ x: 10, y: 0 });
  });

  it('rejects an FPS above the cap and keeps the previous target', () => {
    const clock = installFrameClock();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { simulation, particle } = setupMovingParticle();

    simulation.setFPS(120);
    expect(warn).toHaveBeenCalled();

    simulation.setFPS(15);
    simulation.start();
    clock.advance(100);

    expect(particle.position).toEqual({ x: 10, y: 0 });
  });

  it('rejects non-positive and non-finite FPS values', () => {
    const clock = installFrameClock();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { simulation, particle } = setupMovingParticle();

    simulation.setFPS(0);
    simulation.setFPS(-10);
    simulation.setFPS(Number.NaN);
    simulation.setFPS(Number.POSITIVE_INFINITY);

    simulation.start();
    clock.advance(100);

    expect(warn).toHaveBeenCalledTimes(4);
    expect(particle.position).toEqual({ x: 10, y: 0 });
  });

  it('rewinds every layer and particle on reset, including hidden ones', () => {
    const { simulation, layers, onFrame } = createSimulation();
    const visibleLayer = layers.create('visible');
    const hiddenLayer = layers.create('hidden');
    hiddenLayer.visible = false;

    const first = createParticle(0, 0, 10, '#ffffff', 0.6);
    const second = createParticle(5, 5);
    visibleLayer.particles.push(first);
    hiddenLayer.particles.push(second);

    first.setPosition(30, 40);
    first.setBrightness(0.1);
    first.setFreeze(true);
    first.setVisible(false);
    second.setPosition(60, 70);

    simulation.reset();

    [first, second].forEach((particle) => {
      expect(particle.isFreezed).toBe(false);
      expect(particle.visible).toBe(true);
    });
    expect(first.position).toEqual({ x: 0, y: 0 });
    expect(first.brightness).toBe(0.6);
    expect(second.position).toEqual({ x: 5, y: 5 });
    expect(second.brightness).toBe(1);
    expect(onFrame).toHaveBeenCalledTimes(1);
  });

  it('forgets a removed layer in every system', () => {
    const { simulation, layers } = createSimulation();
    const layer = layers.create('main');

    simulation.loopSystem.apply(layer);
    simulation.forceSystem.apply(layer);
    simulation.collisionSystem.apply(layer);

    simulation.forgetLayer(layer);

    expect(simulation.loopSystem.isRegistered(layer)).toBe(false);
    expect(simulation.forceSystem.isRegistered(layer)).toBe(false);
    expect(simulation.collisionSystem.isRegistered(layer)).toBe(false);
  });

  it('keeps two simulations independent', () => {
    const clock = installFrameClock();
    const first = setupMovingParticle();
    const second = createSimulation({ config: { targetFPS: 10 } });
    const secondLayer = second.layers.create('movers');
    const secondParticle = createParticle(0, 0, 10);
    secondLayer.particles.push(secondParticle);

    first.simulation.start();
    second.simulation.start();
    clock.advance(100);

    expect(first.particle.position).toEqual({ x: 10, y: 0 });
    expect(secondParticle.position).toEqual({ x: 0, y: 0 });
  });
});
