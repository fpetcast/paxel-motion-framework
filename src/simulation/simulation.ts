import type { ILayerInstance } from "../entities/layer";
import type { IMotionParticle } from "../entities/particle";
import type { MotionVector2 } from "../interfaces/particle";
import {
  SimulationConfig,
  SimulationContext,
  type ModCompanion,
} from "../interfaces/simulation";
import { CollisionSystem } from "../systems/collision-system";
import { ForceSystem } from "../systems/force-system";
import { LoopSystem } from "../systems/loop-system";
import { ParticleProcedureRuntime } from "../procedures/runtime";
import type { GridOptions } from "../interfaces/grid";
import { warn } from "../utils/log";

const MAX_DELTA_MS = 200;
const MAX_ACCUMULATED_MS = 250;
const DEFAULT_TARGET_FPS = 15;
const DEFAULT_MAX_FPS = 60;

/**
 * Advances time: fixed-step loop, one instance-owned set of systems and the
 * per-step physics over particles. Drawing is delegated to the context through
 * the onFrame invalidation hook; the simulation never imports the renderer.
 */
class Simulation {
  readonly loopSystem: LoopSystem;
  readonly forceSystem: ForceSystem;
  readonly collisionSystem: CollisionSystem;

  private targetFPS: number;
  private maxFPS: number;

  private lastTime = 0;
  private accumulator = 0;
  private elapsedMs = 0;
  private loopFrameId: number | null = null;
  private running = false;
  private modCompanion: ModCompanion | null = null;
  private procedureRuntime: ParticleProcedureRuntime;
  private stepCount = 0;
  private manualFrameSet = false;
  private manualFrame = 0;

  get isRunning(): boolean {
    return this.running;
  }

  /** Active playback seconds since the last reset; drives u_time. */
  get playbackTimeSeconds(): number {
    return this.elapsedMs / 1000;
  }

  /** Render-only particles produced by the active mod companion. */
  get modRenderParticles() {
    if (this.modCompanion) {
      // Draws can happen while playback is stopped, when no step() has run
      // yet to refresh the proxy layers held by companions such as phosphor.
      this.procedureRuntime.sync();
    }

    return this.modCompanion?.getRenderParticles() ?? [];
  }

  private get frameDuration(): number {
    return 1000 / this.targetFPS;
  }

  constructor(
    private context: SimulationContext,
    config: SimulationConfig = {},
  ) {
    this.targetFPS = this.validFPS(config.targetFPS, DEFAULT_TARGET_FPS);
    this.maxFPS = this.validFPS(config.maxFPS, DEFAULT_MAX_FPS);

    this.loopSystem = new LoopSystem(config.loop);
    this.forceSystem = new ForceSystem(config.force);
    this.collisionSystem = new CollisionSystem(config.collision);

    const grid = context.grid ?? {
      rows: 32,
      columns: 32,
      cellSize: Math.max(1, Math.floor(context.canvas.width / 32)),
    };
    this.procedureRuntime = new ParticleProcedureRuntime(
      context.layers,
      grid,
      this.loopSystem.loopAfterMs / 1000,
    );
  }

  setGridOptions(grid: GridOptions): void {
    this.procedureRuntime.setGrid(grid);
  }

  setLoopDuration(seconds: number): boolean {
    const loopMs = seconds * 1000;

    if (
      typeof seconds !== "number" ||
      !Number.isFinite(seconds) ||
      !Number.isFinite(loopMs) ||
      seconds <= 0
    ) {
      warn("Loop duration must be a finite positive number");
      return false;
    }

    this.loopSystem.setLoopAfter(loopMs);
    this.procedureRuntime.setLoopDuration(seconds);
    return true;
  }

  setLayerProcedures(layer: ILayerInstance, chain: unknown): boolean {
    return this.procedureRuntime.setLayerProcedures(layer.name, chain);
  }

  getRenderParticles(): IMotionParticle[] {
    if (!this.procedureRuntime.hasChains()) {
      return this.context.layers.getParticles();
    }

    return this.procedureRuntime.getRenderParticles();
  }

  renderFrame(frameIndex: number): boolean {
    if (this.running || !Number.isInteger(frameIndex) || frameIndex < 0) {
      return false;
    }

    if (!this.manualFrameSet || frameIndex < this.manualFrame) {
      this.resetState(false);
      this.manualFrameSet = true;
      this.manualFrame = 0;
    }

    if (frameIndex === 0) {
      this.procedureRuntime.setTime(0, 0);
      if (this.procedureRuntime.hasChains()) {
        this.procedureRuntime.sync();
      }
      this.context.onFrame();
      return true;
    }

    while (this.manualFrame < frameIndex) {
      this.elapsedMs += this.frameDuration;
      this.stepCount += 1;
      this.manualFrame += 1;
      this.step(this.frameDuration);
    }

    this.context.onFrame();
    return true;
  }

  start() {
    if (this.running) {
      return;
    }

    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.manualFrameSet = false;

    this.loop();
  }

  stop() {
    if (!this.running) {
      return;
    }

    this.running = false;

    if (this.loopFrameId !== null) {
      cancelAnimationFrame(this.loopFrameId);
      this.loopFrameId = null;
    }
  }

  /**
   * Rewinds playback: every particle on every layer returns to its origin and
   * becomes visible and unfrozen, regardless of current visibility.
   */
  reset() {
    this.resetState(true);
  }

  private resetState(notify: boolean) {
    this.loopSystem.resetTimer();

    this.context.layers.getAll().forEach((layer) => {
      layer.particles.forEach((particle) => {
        particle.restoreOriginalPosition();
        particle.restoreOriginalBrightness();
        particle.setFreeze(false);
        particle.setVisible(true);
      });
    });

    this.accumulator = 0;
    this.elapsedMs = 0;
    this.stepCount = 0;
    this.manualFrameSet = false;
    this.manualFrame = 0;
    this.procedureRuntime.reset();
    this.modCompanion?.reset(this.context.layers);

    if (notify) {
      this.context.onFrame();
    }
  }

  setFPS(fps: number) {
    if (!this.isValidFPS(fps)) {
      warn("FPS must be a finite positive number");
      return;
    }

    if (fps > this.maxFPS) {
      warn("The max fps limit is set to", this.maxFPS);
      return;
    }

    this.targetFPS = fps;
  }

  private validFPS(value: number | undefined, fallback: number): number {
    return value !== undefined && this.isValidFPS(value) ? value : fallback;
  }

  private isValidFPS(value: number): boolean {
    return typeof value === "number" && Number.isFinite(value) && value > 0;
  }

  /** Drops a layer from every system, so a removed layer is no longer simulated. */
  forgetLayer(layer: ILayerInstance) {
    this.loopSystem.unregister(layer);
    this.forceSystem.unregister(layer);
    this.collisionSystem.unregister(layer);
    this.procedureRuntime.forgetLayer(layer.name);
    this.modCompanion?.forgetLayer(layer);
  }

  /** Installs the active mod companion, deactivating the previous one. */
  setModCompanion(companion: ModCompanion | null) {
    if (this.modCompanion === companion) {
      return;
    }

    this.modCompanion?.deactivate(this.context.layers);
    this.modCompanion = companion;
  }

  configureModCompanion(options: Readonly<Record<string, unknown>>) {
    this.modCompanion?.configure(options);
  }

  private loop(now?: number) {
    if (!this.running) {
      return;
    }

    const currentTime = now ?? performance.now();

    const dt = Math.min(currentTime - this.lastTime, MAX_DELTA_MS);
    this.lastTime = currentTime;
    this.accumulator = Math.min(this.accumulator + dt, MAX_ACCUMULATED_MS);

    while (this.accumulator >= this.frameDuration) {
      this.elapsedMs += this.frameDuration;
      this.stepCount += 1;
      this.step(this.frameDuration);
      this.accumulator -= this.frameDuration;
    }

    this.context.onFrame();

    if (this.running) {
      this.loopFrameId = requestAnimationFrame(this.loop.bind(this));
    }
  }

  /** One fixed tick: exactly one frame duration of simulated time. */
  private step(dt: number) {
    this.procedureRuntime.setTime(this.elapsedMs / 1000, this.stepCount);
    this.loopSystem.update(dt);

    const layers = this.context.layers.getAll();

    for (const layer of layers) {
      if (!layer.visible) {
        continue;
      }

      const isForceEnabled = this.forceSystem.isRegistered(layer);
      const isCollisionEnabled = this.collisionSystem.isRegistered(layer);

      const totalLayerForce = isForceEnabled
        ? this.forceSystem.getLayerForcesResult(layer)
        : undefined;

      const collisionOptions = isCollisionEnabled
        ? this.collisionSystem.getLayerCollisionOptions(layer)
        : undefined;

      const collidersLayers = isCollisionEnabled
        ? this.collisionSystem.getLayerColliders(layer)
        : [];

      const collidersParticles = collidersLayers.length > 0
        ? this.context.layers.getParticles({ includeLayers: collidersLayers })
        : [];

      for (const particle of layer.particles) {
        if (particle.isFreezed) {
          continue;
        }

        let updatePos: MotionVector2 = { ...particle.position };

        if (totalLayerForce) {
          updatePos = this.forceSystem.applyForceToParticle(totalLayerForce, particle);
        }

        if (isCollisionEnabled) {
          if (collisionOptions?.stopOnBounds) {
            const checkBoundsCollision = this.collisionSystem.checkBoundsCollision(
              this.context.canvas,
              layer,
              particle,
              updatePos
            );

            if (checkBoundsCollision) {
              this.collisionSystem.resolveCollisionResponse(particle, collisionOptions);
              continue;
            }
          }

          let isParticleCollision = false;

          for (const colliderParticle of collidersParticles) {
            if (particle.id === colliderParticle.id) {
              continue;
            }

            isParticleCollision = this.collisionSystem.checkParticleCollision(
              layer,
              particle,
              updatePos,
              colliderParticle
            );

            if (isParticleCollision) {
              break;
            }
          }

          if (isParticleCollision) {
            continue;
          }
        }

        particle.setPosition(updatePos.x, updatePos.y);
      }
    }

    this.loopSystem.checkLoop();

    if (this.procedureRuntime.hasChains()) {
      this.procedureRuntime.sync();
      this.modCompanion?.update(this.frameDuration / 1000, this.procedureRuntime.getLayersView());
    } else {
      if (this.modCompanion) {
        // Keep any proxy references retained by a companion in sync after the
        // last procedure chain has been removed.
        this.procedureRuntime.sync();
      }
      this.modCompanion?.update(this.frameDuration / 1000, this.context.layers);
    }
  }
}

export { Simulation };
