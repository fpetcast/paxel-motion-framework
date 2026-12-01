import { describe, expect, it } from 'vitest';
import { LayersController } from '../../controllers/layers-controller';
import { createParticle } from '../../test/helpers/fixtures';
import { PhosphorCompanion } from './companion';
import { normalizePhosphorOptions } from './options';

function setup(options: Readonly<Record<string, unknown>> = {}) {
  const layers = new LayersController();
  const layer = layers.create('main');
  const particle = createParticle(0, 0, 10, '#ffcc00');
  layer.particles.push(particle);

  const companion = new PhosphorCompanion(
    normalizePhosphorOptions(options),
  );

  return { layers, layer, particle, companion };
}

describe('PhosphorCompanion', () => {
  it('creates an afterimage at the previous position after movement', () => {
    const { layers, particle, companion } = setup();

    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(0);

    particle.setPosition(10, 0);
    companion.update(0.1, layers);

    const afterimages = companion.getRenderParticles();

    expect(afterimages).toHaveLength(1);
    expect(afterimages[0].position).toEqual({ x: 0, y: 0 });
    expect(afterimages[0].size).toEqual({ x: 10, y: 10 });
    expect(afterimages[0].getColor()).toBe('#ffcc00');
    expect(afterimages[0].brightness).toBe(1);
  });

  it('decays afterimages and removes them at the end of their lifetime', () => {
    const { layers, particle, companion } = setup({ persistenceMs: 600 });

    companion.update(0.1, layers);
    particle.setPosition(10, 0);
    companion.update(0.1, layers);

    companion.update(0.3, layers);
    expect(companion.getRenderParticles()[0].brightness).toBeCloseTo(0.5);

    companion.update(0.3, layers);
    expect(companion.getRenderParticles()).toHaveLength(0);
  });

  it('does not create afterimages for frozen particles', () => {
    const { layers, particle, companion } = setup();

    companion.update(0.1, layers);
    particle.setFreeze(true);
    particle.setPosition(10, 0);
    companion.update(0.1, layers);

    expect(companion.getRenderParticles()).toHaveLength(0);

    particle.setFreeze(false);
    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(0);
  });

  it('caps the number of afterimages', () => {
    const { layers, particle, companion } = setup({
      persistenceMs: 5000,
      maxTrailParticles: 64,
    });

    companion.update(0.001, layers);

    for (let i = 1; i <= 100; i += 1) {
      particle.setPosition(i * 10, 0);
      companion.update(0.001, layers);
    }

    expect(companion.getRenderParticles()).toHaveLength(64);
  });

  it('hides afterimages with their layer', () => {
    const { layers, layer, particle, companion } = setup();

    companion.update(0.1, layers);
    particle.setPosition(10, 0);
    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(1);

    layer.visible = false;
    expect(companion.getRenderParticles()).toHaveLength(0);
  });

  it('clears afterimages and history on reset, deactivate and layer removal', () => {
    const { layers, layer, particle, companion } = setup();

    companion.update(0.1, layers);
    particle.setPosition(10, 0);
    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(1);

    companion.reset(layers);
    expect(companion.getRenderParticles()).toHaveLength(0);

    companion.update(0.1, layers);
    particle.setPosition(20, 0);
    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(1);

    companion.forgetLayer(layer);
    expect(companion.getRenderParticles()).toHaveLength(0);

    particle.setPosition(30, 0);
    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(0);

    particle.setPosition(40, 0);
    companion.update(0.1, layers);
    expect(companion.getRenderParticles()).toHaveLength(1);

    companion.deactivate(layers);
    expect(companion.getRenderParticles()).toHaveLength(0);
  });

  it('keeps afterimages when options are reconfigured', () => {
    const { layers, particle, companion } = setup();

    companion.update(0.1, layers);
    particle.setPosition(10, 0);
    companion.update(0.1, layers);

    companion.configure({
      persistenceMs: 1000,
      glow: 1,
      maxTrailParticles: 100,
    });

    expect(companion.getRenderParticles()).toHaveLength(1);

    companion.update(0.5, layers);
    expect(companion.getRenderParticles()[0].brightness).toBeCloseTo(0.5);
  });

  it('keeps two companions independent', () => {
    const first = setup();
    const second = setup();

    first.companion.update(0.1, first.layers);
    second.companion.update(0.1, second.layers);
    first.particle.setPosition(10, 0);
    second.particle.setPosition(20, 0);
    first.companion.update(0.1, first.layers);
    second.companion.update(0.1, second.layers);

    first.companion.reset(first.layers);

    expect(first.companion.getRenderParticles()).toHaveLength(0);
    expect(second.companion.getRenderParticles()).toHaveLength(1);
  });
});
