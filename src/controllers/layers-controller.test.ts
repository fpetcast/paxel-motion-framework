import { describe, expect, it, vi } from 'vitest';
import { LayersController } from './layers-controller';
import { createParticle } from '../test/helpers/fixtures';

describe('LayersController', () => {
  it('creates layers and tracks the first one as active', () => {
    const controller = new LayersController();

    const first = controller.create('first');
    const second = controller.create('second');

    expect(controller.list()).toEqual(['first', 'second']);
    expect(controller.getByName('first')).toBe(first);
    expect(controller.getByIndex(1)).toBe(second);
    expect(controller.getById(second._id)).toBe(second);
    expect(controller.getActive()).toBe(first);
  });

  it('returns undefined for an unknown layer', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const controller = new LayersController();

    expect(controller.getByName('missing')).toBeUndefined();
  });

  it('drops a layer and keeps the remaining lookup consistent', () => {
    const controller = new LayersController();
    controller.create('first');
    const second = controller.create('second');
    const third = controller.create('third');

    expect(controller.drop('first')).toBe(0);

    expect(controller.list()).toEqual(['second', 'third']);
    expect(controller.getByName('second')).toBe(second);
    expect(controller.getByName('third')).toBe(third);
    expect(controller.getByIndex(0)).toBe(second);
  });

  it('reorders layers', () => {
    const controller = new LayersController();
    controller.create('first');
    controller.create('second');
    const third = controller.create('third');

    controller.changeOrder('third', 0);

    expect(controller.list()).toEqual(['third', 'first', 'second']);
    expect(controller.getByIndex(0)).toBe(third);
  });

  it('keeps the name lookup consistent after a reorder', () => {
    const controller = new LayersController();
    const first = controller.create('first');
    const third = controller.create('third');

    controller.changeOrder('third', 0);

    expect(controller.getByName('first')).toBe(first);
    expect(controller.getByName('third')).toBe(third);
    expect(controller.drop('first')).toBe(1);
    expect(controller.list()).toEqual(['third']);
  });

  it('filters particles by layer visibility, particle visibility and layer names', () => {
    const controller = new LayersController();
    const first = controller.create('first');
    const second = controller.create('second');

    first.particles.push(createParticle(0, 0), createParticle(10, 0));
    second.particles.push(createParticle(20, 0));

    expect(controller.getParticles()).toHaveLength(3);

    first.particles[1].setVisible(false);
    expect(controller.getParticles()).toHaveLength(2);

    second.visible = false;
    expect(controller.getParticles()).toHaveLength(1);

    second.visible = true;
    expect(controller.getParticles({ includeLayers: ['second'] })).toHaveLength(1);
    expect(controller.getParticles({ excludeLayers: ['first'] })).toHaveLength(1);
  });

  it('resizes every particle on every layer', () => {
    const controller = new LayersController();
    const first = controller.create('first');
    const second = controller.create('second');

    first.particles.push(createParticle(0, 0, 4));
    second.particles.push(createParticle(10, 0, 4));

    controller.resizeParticles(8, 8);

    expect(first.particles[0].size).toEqual({ x: 8, y: 8 });
    expect(second.particles[0].size).toEqual({ x: 8, y: 8 });
  });

  it('clears one layer and all layers', () => {
    const controller = new LayersController();
    const first = controller.create('first');
    const second = controller.create('second');

    first.particles.push(createParticle());
    second.particles.push(createParticle());

    controller.clear('first');

    expect(first.particles).toHaveLength(0);
    expect(second.particles).toHaveLength(1);

    controller.clearAll();

    expect(second.particles).toHaveLength(0);
    expect(second.lookup.size).toBe(0);
  });
});
