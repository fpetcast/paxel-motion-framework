import { ILayerInstance } from "../entities/layer";
import { LoopSystemOptions } from "../interfaces/systems";
import { SystemAbstract } from "./system.abstract";

const DEFAULT_LOOP_AFTER_MS = 2000;

class LoopSystem extends SystemAbstract {
  private loopAfter: number;
  private loopTimer: number;

  constructor(options: LoopSystemOptions = {}) {
    super();

    this.loopAfter = this.validDuration(options.loopAfterMs);
    this.loopTimer = this.loopAfter;
  }

  get loopAfterMs() {
    return this.loopAfter;
  }

  update(time: number) {
    this.loopTimer -= time;
  };

  checkLoop(): boolean {
    if (this.loopTimer > 0) {
      return false;
    }

    this.registry.forEach((layer) => {
      this.loop(layer);
    })

    this.resetTimer();

    return true;
  }

  /**
   * Restarts the loop countdown without touching particles.
   * Playback rewind lives in Simulation.reset().
   */
  resetTimer() {
    this.loopTimer = this.loopAfter;
  }

  setLoopAfter(after: number) {
    if (this.isValidDuration(after)) {
      this.loopAfter = after;
    }
  }

  private validDuration(value: number | undefined): number {
    return value !== undefined && this.isValidDuration(value)
      ? value
      : DEFAULT_LOOP_AFTER_MS;
  }

  private isValidDuration(value: number): boolean {
    return typeof value === "number" && Number.isFinite(value) && value > 0;
  }

  private loop(layer: ILayerInstance) {
    const particles = layer.particles;
    particles.forEach((particle) => {
      particle.restoreOriginalPosition();
      particle.setFreeze(false);
      particle.setVisible(true);
    });
  }
}

export { LoopSystem }
