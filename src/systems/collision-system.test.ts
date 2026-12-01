import { describe, expect, it } from 'vitest';
import { CollisionSystem } from './collision-system';
import { PaxelParticle } from '../entities/particle';
import { createCanvas } from '../test/helpers/canvas';
import { createLayer, createParticle } from '../test/helpers/fixtures';

describe('CollisionSystem', () => {
  it('detects overlapping colliders and ignores touching edges', () => {
    const system = new CollisionSystem();

    expect(system.isColliding(
      { position: { x: 0, y: 0 }, size: { x: 10, y: 10 } },
      { position: { x: 5, y: 5 }, size: { x: 10, y: 10 } },
    )).toBe(true);

    expect(system.isColliding(
      { position: { x: 10, y: 0 }, size: { x: 10, y: 10 } },
      { position: { x: 0, y: 0 }, size: { x: 10, y: 10 } },
    )).toBe(false);
  });

  it('reports every out-of-bounds edge', () => {
    const system = new CollisionSystem();
    const canvas = createCanvas(100, 100);
    const size = { x: 10, y: 10 };

    expect(system.isOutOfBounds({ position: { x: -1, y: 0 }, size }, canvas).outLeft).toBe(true);
    expect(system.isOutOfBounds({ position: { x: 100, y: 0 }, size }, canvas).outRight).toBe(true);
    expect(system.isOutOfBounds({ position: { x: 0, y: -1 }, size }, canvas).outTop).toBe(true);
    expect(system.isOutOfBounds({ position: { x: 0, y: 100 }, size }, canvas).outBottom).toBe(true);
    expect(system.isOutOfBounds({ position: { x: 50, y: 50 }, size }, canvas).out).toBe(false);
  });

  it('clamps stopOnBounds on the bottom edge using the particle height', () => {
    const system = new CollisionSystem();
    const layer = createLayer('main');
    const particle = new PaxelParticle({
      position: { x: 10, y: 0 },
      width: 4,
      height: 10,
    });

    system.apply(layer);
    system.setLayerCollisionOptions(layer, { stopOnBounds: true });

    const hit = system.checkBoundsCollision(createCanvas(100, 100), layer, particle, { x: 10, y: 100 });

    expect(hit).toBe(true);
    expect(particle.position).toEqual({ x: 10, y: 90 });
    expect(particle.isFreezed).toBe(true);
  });

  it('clamps stopOnBounds on the right edge using the particle width', () => {
    const system = new CollisionSystem();
    const layer = createLayer('main');
    const particle = new PaxelParticle({
      position: { x: 0, y: 10 },
      width: 4,
      height: 10,
    });

    system.apply(layer);
    system.setLayerCollisionOptions(layer, { stopOnBounds: true });

    const hit = system.checkBoundsCollision(createCanvas(100, 100), layer, particle, { x: 100, y: 10 });

    expect(hit).toBe(true);
    expect(particle.position).toEqual({ x: 96, y: 10 });
  });

  it('clamps stopOnBounds on the top and left edges', () => {
    const system = new CollisionSystem();
    const layer = createLayer('main');
    const particle = createParticle(0, 0, 10);

    system.apply(layer);
    system.setLayerCollisionOptions(layer, { stopOnBounds: true });

    expect(system.checkBoundsCollision(createCanvas(100, 100), layer, particle, { x: 20, y: -1 })).toBe(true);
    expect(particle.position).toEqual({ x: 20, y: 0 });

    expect(system.checkBoundsCollision(createCanvas(100, 100), layer, particle, { x: -1, y: 20 })).toBe(true);
    expect(particle.position).toEqual({ x: 0, y: 20 });
  });

  it('resolves destroy, loop and freeze responses', () => {
    const system = new CollisionSystem();
    const destroyed = createParticle(0, 0);
    const looped = createParticle(0, 0);
    const frozen = createParticle(0, 0);

    destroyed.setPosition(20, 20);
    system.resolveCollisionResponse(destroyed, { destroyOnCollision: true });

    expect(destroyed.visible).toBe(false);
    expect(destroyed.isFreezed).toBe(true);

    looped.setPosition(20, 20);
    system.resolveCollisionResponse(looped, { loopOnCollision: true });

    expect(looped.position).toEqual({ x: 0, y: 0 });

    frozen.setPosition(20, 20);
    system.resolveCollisionResponse(frozen, {});

    expect(frozen.isFreezed).toBe(true);
    expect(frozen.position).toEqual({ x: 20, y: 20 });
  });

  it('merges layer collision options across updates', () => {
    const system = new CollisionSystem();
    const layer = createLayer('main');

    system.setLayerCollisionOptions(layer, { stopOnBounds: true });
    system.setLayerCollisionOptions(layer, { destroyOnCollision: true });

    expect(system.getLayerCollisionOptions(layer)).toEqual({
      stopOnBounds: true,
      destroyOnCollision: true,
    });
  });

  it('detects a particle collision and resolves the moving particle', () => {
    const system = new CollisionSystem();
    const layer = createLayer('main');
    const moving = createParticle(10, 10, 10);
    const collider = createParticle(5, 5, 10);

    system.apply(layer);
    system.setLayerCollisionOptions(layer, { stopOnBounds: true });

    const collided = system.checkParticleCollision(layer, moving, { x: 5, y: 5 }, collider);

    expect(collided).toBe(true);
    expect(moving.isFreezed).toBe(true);
  });
});
