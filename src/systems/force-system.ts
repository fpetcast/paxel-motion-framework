import { ILayerInstance } from "../entities/layer";
import { MotionVector2 } from "../interfaces/particle";
import { ForceSystemOptions, IForce } from "../interfaces/systems";
import { PaxelParticle } from "../entities/particle";
import { SystemAbstract } from "./system.abstract";

class ForceSystem extends SystemAbstract {
  private forces: IForce[] = [];
  private forcesOnLayers: Map<ILayerInstance, IForce[]> = new Map();

  constructor(_options: ForceSystemOptions = {}) {
    super();
  }

  update(_time: number) { };

  clear() {
    this.forces = [];
    this.forcesOnLayers.clear();
  }

  addForceToLayer(layer: ILayerInstance, forceName: string) {
    const force = this.getForceByName(forceName);

    if (!force) {
      return;
    }

    const layerForces = this.getForcesOnLayer(layer);

    if (layerForces.includes(force)) {
      return;
    }

    this.forcesOnLayers.set(layer, [...layerForces, force]);
  }

  removeForceFromLayer(layer: ILayerInstance, forceName: string) {
    const layerForces = this.getForcesOnLayer(layer);
    const nextForces = layerForces.filter((force) => force.name !== forceName);

    if (nextForces.length > 0) {
      this.forcesOnLayers.set(layer, nextForces);
    } else {
      this.forcesOnLayers.delete(layer);
    }
  }

  getForcesOnLayer(layer: ILayerInstance) {
    return this.forcesOnLayers.get(layer) || [];
  }

  getLayerForcesResult(layer: ILayerInstance): MotionVector2 {
    const forces = this.getForcesOnLayer(layer);

    return forces.reduce<MotionVector2>((result, force) => {
      result.x += force.intensity.x;
      result.y += force.intensity.y;

      return result;
    }, { x: 0, y: 0 });
  }


  getForceByName(forceName: string): IForce | undefined {
    return this.forces.find((force) => force.name === forceName);
  }

  /**
   * Registers a force, updating it in place when the name already exists.
   * Layer associations hold the force object, so replacing it would detach
   * the update from the layers that already use it.
   */
  upsertForce(name: string, intensity: MotionVector2) {
    const existing = this.getForceByName(name);

    if (existing) {
      existing.intensity = intensity;
      return;
    }

    this.forces.push({
      name,
      intensity
    });
  }

  removeForce(name: string) {
    const removeIndex = this.forces.findIndex((force) => force.name === name);

    if (removeIndex < 0) {
      return -1;
    }

    const [removed] = this.forces.splice(removeIndex, 1);

    this.forcesOnLayers.forEach((layerForces, layer) => {
      const nextForces = layerForces.filter((force) => force !== removed);

      if (nextForces.length > 0) {
        this.forcesOnLayers.set(layer, nextForces);
      } else {
        this.forcesOnLayers.delete(layer);
      }
    });

    return removeIndex;
  }

  applyForceToParticle(forceIntensity: MotionVector2, particle: PaxelParticle): MotionVector2 {
    const appliedForce = this.computeForce(particle, forceIntensity);

    return {
      x: particle.position.x + appliedForce.x,
      y: particle.position.y + appliedForce.y
    };
  }

  /**
   * Convert force from grid unit to pixels
   * @param particle 
   * @param force vector representing x and y units on grid per step 
   * @returns 
   */
  private computeForce(particle: PaxelParticle, force: MotionVector2): MotionVector2 {
    return {
      x: particle.size.x * force.x,
      y: particle.size.y * force.y
    }
  }
}

export { ForceSystem }
