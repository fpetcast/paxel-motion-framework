import type { IMotionParticle } from "../entities/particle";
import type { Layer } from "../entities/layer";
import type { CollisionSystemOptions, ForceSystemOptions, LoopSystemOptions } from "./systems";

/**
 * Narrow view of the layer container owned by the renderer.
 * The simulation never imports controllers, only this contract.
 */
export interface LayersSource {
  getAll(): Layer[];
  getParticles(filter?: {
    excludeLayers?: string[],
    includeLayers?: string[],
  }): IMotionParticle[];
}

export interface SimulationContext {
  layers: LayersSource;
  canvas: HTMLCanvasElement; // bounds for collision
  onFrame: () => void;       // presentation invalidation hook
}

export interface SimulationConfig {
  targetFPS?: number;        // default 15
  maxFPS?: number;           // default 60, guard accepted by setFPS only
  loop?: LoopSystemOptions;
  force?: ForceSystemOptions;
  collision?: CollisionSystemOptions;
}
