import type { Layer } from "../../entities/layer";
import { PaxelParticle } from "../../entities/particle";
import type { PhosphorModOptions } from "../../interfaces/mods";
import type { ModCompanion, LayersSource } from "../../interfaces/simulation";
import { normalizePhosphorOptions } from "./options";

interface PositionHistory {
  x: number;
  y: number;
  layer: Layer;
}

interface Afterimage {
  particle: PaxelParticle;
  layer: Layer;
  ageMs: number;
  initialBrightness: number;
}

/**
 * Phosphor keeps render-only afterimages at previous particle positions.
 * Live particles are never dimmed; only the afterimages decay.
 */
class PhosphorCompanion implements ModCompanion {
  private options: PhosphorModOptions;
  private previous = new Map<string, PositionHistory>();
  private afterimages: Afterimage[] = [];

  constructor(options: PhosphorModOptions) {
    this.options = options;
  }

  update(dtSeconds: number, layers: LayersSource) {
    this.decayAfterimages(dtSeconds * 1000);

    const seen = new Set<string>();

    layers.getAll().forEach((layer) => {
      if (!layer.visible) {
        return;
      }

      layer.particles.forEach((particle) => {
        seen.add(particle.id);
        this.trackParticle(layer, particle);
      });
    });

    this.previous.forEach((history, id) => {
      if (history.layer.visible && !seen.has(id)) {
        this.previous.delete(id);
      }
    });
  }

  configure(options: Readonly<Record<string, unknown>>) {
    this.options = normalizePhosphorOptions(options);
  }

  reset(_layers: LayersSource) {
    this.clear();
  }

  deactivate(_layers: LayersSource) {
    this.clear();
  }

  forgetLayer(layer: Layer) {
    this.previous.forEach((history, id) => {
      if (history.layer === layer || history.layer._id === layer._id) {
        this.previous.delete(id);
      }
    });
    this.afterimages = this.afterimages.filter(
      (afterimage) =>
        afterimage.layer !== layer && afterimage.layer._id !== layer._id,
    );
  }

  getRenderParticles() {
    return this.afterimages
      .filter((afterimage) => afterimage.layer.visible && afterimage.particle.visible)
      .map((afterimage) => afterimage.particle);
  }

  private trackParticle(layer: Layer, particle: PaxelParticle) {
    const previous = this.previous.get(particle.id);
    const current = { x: particle.position.x, y: particle.position.y };

    if (!previous) {
      this.previous.set(particle.id, { ...current, layer });
      return;
    }

    if (particle.isFreezed) {
      previous.x = current.x;
      previous.y = current.y;
      return;
    }

    const moved = previous.x !== current.x || previous.y !== current.y;

    if (moved) {
      this.spawnAfterimage(
        layer,
        particle,
        previous.x,
        previous.y,
      );
    }

    previous.x = current.x;
    previous.y = current.y;
    previous.layer = layer;
  }

  private spawnAfterimage(
    layer: Layer,
    source: PaxelParticle,
    x: number,
    y: number,
  ) {
    if (source.brightness <= 0) {
      return;
    }

    const particle = new PaxelParticle({
      position: { x, y },
      width: source.size.x,
      height: source.size.y,
      color: source.getColor(),
      brightness: source.brightness,
    });

    this.afterimages.push({
      particle,
      layer,
      ageMs: 0,
      initialBrightness: source.brightness,
    });

    while (this.afterimages.length > this.options.maxTrailParticles) {
      this.afterimages.shift();
    }
  }

  private decayAfterimages(dtMs: number) {
    this.afterimages.forEach((afterimage) => {
      afterimage.ageMs += dtMs;
      const remaining = 1 - afterimage.ageMs / this.options.persistenceMs;

      if (remaining <= 0) {
        afterimage.particle.setVisible(false);
        return;
      }

      afterimage.particle.setBrightness(
        afterimage.initialBrightness * remaining,
      );
    });

    this.afterimages = this.afterimages.filter(
      (afterimage) => afterimage.particle.visible,
    );
  }

  private clear() {
    this.previous.clear();
    this.afterimages = [];
  }
}

export { PhosphorCompanion };
