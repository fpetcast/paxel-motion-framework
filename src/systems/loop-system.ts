import { ILayerInstance } from "../entities/layer";
import { LoopSystemOptions } from "../interfaces/systems";
import { SystemAbstract } from "./system.abstract";

const DEFAULT_LOOP_AFTER_MS = 2000;

class LoopSystem extends SystemAbstract {
  private loopAfter: number;
  private loopTimer: number;

  constructor(options: LoopSystemOptions = {}) {
    super();

    this.loopAfter = options.loopAfterMs ?? DEFAULT_LOOP_AFTER_MS;
    this.loopTimer = this.loopAfter;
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
    this.loopAfter = after;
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
