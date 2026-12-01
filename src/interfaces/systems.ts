import { ILayerInstance } from "../entities/layer";
import { MotionVector2 } from "./particle"

export interface Collider {
  size: MotionVector2,
  position: MotionVector2
}

export interface IForce {
  name: string,
  intensity: MotionVector2,
}

export interface LayerCollisionOptions {
  colliders?: string[]; // layers colliders
  stopOnBounds?: boolean;
  destroyOnCollision?: boolean;
  loopOnCollision?: boolean;
}

export type CollisionResponse = "loop" | "destroy" | "freeze";

/** Options accepted by the loop system at construction. */
export interface LoopSystemOptions {
  loopAfterMs?: number;
}

/** Reserved for Phase 2 CPU companions; empty today. */
export interface ForceSystemOptions { }

/** System-level collision options; per-layer options stay in the public API. */
export interface CollisionSystemOptions { }

export interface ISystem {
  registry: Map<string, ILayerInstance>
  apply: (layer: ILayerInstance, apply: boolean) => void
  toggle: (layer: ILayerInstance) => void
  register: (layer: ILayerInstance) => void
  unregister: (layer: ILayerInstance) => boolean
  update: (time: number) => void
}
