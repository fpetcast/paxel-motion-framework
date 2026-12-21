import type { IMotionParticle } from "../entities/particle";
import type { Layer } from "../entities/layer";
import type { GridOptions } from "./grid";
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
  grid?: GridOptions;
}

export interface SimulationConfig {
  targetFPS?: number;        // default 15
  maxFPS?: number;           // default 60, upper bound validated by setFPS
  loop?: LoopSystemOptions;
  force?: ForceSystemOptions;
  collision?: CollisionSystemOptions;
}

/** Mod-owned CPU companion hosted by the simulation, one active at most. */
export interface ModCompanion {
  update(dtSeconds: number, layers: LayersSource): void;
  configure(options: Readonly<Record<string, unknown>>): void;
  reset(layers: LayersSource): void;
  deactivate(layers: LayersSource): void;
  forgetLayer(layer: Layer): void;
  getRenderParticles(): readonly IMotionParticle[];
}
