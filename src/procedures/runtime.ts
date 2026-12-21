import { Layer } from "../entities/layer";
import { PaxelParticle } from "../entities/particle";
import type {
  ProcedureContext,
  ProcedureGrid,
  ProcedureParticle,
  ProcedureTime,
} from "../interfaces/procedures";
import type { LayersSource } from "../interfaces/simulation";
import { error } from "../utils/log";
import type { NormalizedProcedure } from "./definition";
import { ProcedureRegistry } from "./registry";
import { normalizePhase } from "./time";

interface StageCache {
  readonly key: string;
  readonly output: readonly ProcedureParticle[];
}

interface LayerProcedureState {
  readonly chain: readonly NormalizedProcedure[];
  readonly caches: Array<StageCache | undefined>;
}

const DEFAULT_LOOP_SECONDS = 2;

function hashString(hash: number, value: string): number {
  let next = hash;

  for (let index = 0; index < value.length; index += 1) {
    next ^= value.charCodeAt(index);
    next = Math.imul(next, 16777619);
  }

  return next >>> 0;
}

function mixNumber(hash: number, value: number): number {
  const quantized = Math.round(value * 100000);
  let next = hash ^ Math.imul(quantized, 0x9e3779b1);
  next ^= next >>> 16;
  next = Math.imul(next, 0x7feb352d);
  next ^= next >>> 15;
  return next >>> 0;
}

function signatureOf(particles: readonly ProcedureParticle[]): string {
  let first = 2166136261;
  let second = 0x9e3779b9;
  first = mixNumber(first, particles.length);
  second = mixNumber(second, particles.length);

  for (const particle of particles) {
    first = hashString(first, particle.id);
    second = hashString(second, particle.sourceId);
    first = mixNumber(first, particle.row);
    second = mixNumber(second, particle.column);
    first = mixNumber(first, particle.ordinal);
    second = mixNumber(second, particle.position.x);
    first = mixNumber(first, particle.position.y);
    second = mixNumber(second, particle.size.x);
    first = mixNumber(first, particle.size.y);
    second = hashString(second, particle.color);
    first = mixNumber(first, particle.brightness);
    second = mixNumber(second, particle.visible ? 1 : 0);
  }

  return `${particles.length}:${first}:${second}`;
}

function toProcedureParticles(
  particles: readonly PaxelParticle[],
  cellSize: number,
): readonly ProcedureParticle[] {
  const size = Math.max(1, cellSize);

  return particles.map((particle, ordinal) => ({
    id: particle.id,
    sourceId: particle.id,
    row: Math.floor(particle.position.y / size),
    column: Math.floor(particle.position.x / size),
    ordinal,
    position: { x: particle.position.x, y: particle.position.y },
    size: { x: particle.size.x, y: particle.size.y },
    color: particle.getColor(),
    brightness: particle.brightness,
    visible: particle.visible,
  }));
}

function toDerivedParticles(
  particles: readonly ProcedureParticle[],
): PaxelParticle[] {
  return particles.map((particle) => {
    const derived = new PaxelParticle({
      id: particle.id,
      position: { x: particle.position.x, y: particle.position.y },
      width: particle.size.x,
      height: particle.size.y,
      color: particle.color,
      brightness: particle.brightness,
    });

    if (!particle.visible) {
      derived.setVisible(false);
    }

    return derived;
  });
}

class ParticleProcedureRuntime {
  private readonly registry = new ProcedureRegistry();
  private readonly states = new Map<string, LayerProcedureState>();
  private readonly proxies = new Map<Layer, Layer>();
  private orderedProxies: Layer[] = [];
  private time: ProcedureTime;

  constructor(
    private readonly source: LayersSource,
    private grid: ProcedureGrid,
    initialLoopDurationSeconds: number = DEFAULT_LOOP_SECONDS,
  ) {
    const loopDurationSeconds = Number.isFinite(initialLoopDurationSeconds) &&
      initialLoopDurationSeconds > 0
      ? initialLoopDurationSeconds
      : DEFAULT_LOOP_SECONDS;

    this.time = {
      timeSeconds: 0,
      frameIndex: 0,
      loopDurationSeconds,
      loopTimeSeconds: 0,
      loopPhase: 0,
    };
  }

  hasChains(): boolean {
    return this.states.size > 0;
  }

  setGrid(grid: ProcedureGrid): void {
    this.grid = { ...grid };
    this.clearCaches();
  }

  setLoopDuration(seconds: number): void {
    const loopDurationSeconds = Number.isFinite(seconds) && seconds > 0
      ? seconds
      : DEFAULT_LOOP_SECONDS;
    this.time = {
      ...this.time,
      loopDurationSeconds,
      loopTimeSeconds: this.loopTime(this.time.timeSeconds, loopDurationSeconds),
      loopPhase: normalizePhase(this.time.timeSeconds / loopDurationSeconds),
    };
    this.clearCaches();
  }

  setTime(timeSeconds: number, frameIndex: number): void {
    const loopDurationSeconds = this.time.loopDurationSeconds;
    const loopTimeSeconds = this.loopTime(timeSeconds, loopDurationSeconds);
    this.time = {
      timeSeconds,
      frameIndex,
      loopDurationSeconds,
      loopTimeSeconds,
      loopPhase: normalizePhase(loopTimeSeconds / loopDurationSeconds),
    };
  }

  setLayerProcedures(layerName: string, specs: unknown): boolean {
    try {
      const chain = this.registry.normalizeChain(specs);

      if (chain.length === 0) {
        this.states.delete(layerName);
        return true;
      }

      this.states.set(layerName, {
        chain,
        caches: chain.map(() => undefined),
      });
      return true;
    } catch (cause) {
      error(
        "Cannot apply procedures:",
        layerName,
        cause instanceof Error ? cause.message : cause,
      );
      return false;
    }
  }

  forgetLayer(layerName: string): void {
    this.states.delete(layerName);
    this.proxies.forEach((_proxy, source) => {
      if (source.name === layerName) {
        this.proxies.delete(source);
      }
    });
  }

  reset(): void {
    this.clearCaches();
    this.setTime(0, 0);
  }

  sync(): void {
    this.updateProxies();
  }

  getLayersView(): LayersSource {
    return {
      getAll: () => this.orderedProxies,
      getParticles: (filterOptions) =>
        this.collectVisibleParticles(filterOptions),
    };
  }

  getRenderParticles(): PaxelParticle[] {
    this.updateProxies();
    return this.collectVisibleParticles();
  }

  private clearCaches(): void {
    this.states.forEach((state) => {
      state.caches.fill(undefined);
    });
  }

  private loopTime(timeSeconds: number, loopDurationSeconds: number): number {
    return ((timeSeconds % loopDurationSeconds) + loopDurationSeconds) % loopDurationSeconds;
  }

  private updateProxies(): void {
    const seen = new Set<Layer>();
    const ordered: Layer[] = [];

    this.source.getAll().forEach((layer) => {
      seen.add(layer);
      let proxy = this.proxies.get(layer);

      if (!proxy) {
        proxy = new Layer({
          name: layer.name,
          particles: [],
          visible: layer.visible,
        });
        this.proxies.set(layer, proxy);
      }

      proxy._id = layer._id;
      proxy.name = layer.name;
      proxy.visible = layer.visible;

      const state = this.states.get(layer.name);

      if (!state) {
        proxy.particles = layer.particles;
      } else if (!layer.visible) {
        proxy.particles = [];
      } else {
        proxy.particles = this.evaluateLayer(layer, state);
      }

      ordered.push(proxy);
    });

    this.proxies.forEach((_proxy, source) => {
      if (!seen.has(source)) {
        this.proxies.delete(source);
      }
    });
    this.orderedProxies = ordered;
  }

  private evaluateLayer(
    layer: Layer,
    state: LayerProcedureState,
  ): PaxelParticle[] {
    const context: ProcedureContext = { grid: this.grid, time: this.time };
    let input = toProcedureParticles(layer.particles, this.grid.cellSize);

    state.chain.forEach((stage, index) => {
      const timeKey = stage.definition.timeDependent
        ? `|${this.time.frameIndex}|${this.time.timeSeconds}`
        : "";
      const key = `${signatureOf(input)}${timeKey}`;
      const cached = state.caches[index];

      if (cached?.key === key) {
        input = cached.output;
        return;
      }

      const output = stage.definition.evaluate(input, stage.options, context);
      state.caches[index] = { key, output };
      input = output;
    });

    return toDerivedParticles(input);
  }

  private collectVisibleParticles(filter?: {
    excludeLayers?: string[];
    includeLayers?: string[];
  }): PaxelParticle[] {
    const result: PaxelParticle[] = [];

    for (const layer of this.orderedProxies) {
      if (!layer.visible) {
        continue;
      }

      const included = filter?.includeLayers
        ? filter.includeLayers.includes(layer.name)
        : true;
      const excluded = filter?.excludeLayers?.includes(layer.name) ?? false;

      if (!included || excluded) {
        continue;
      }

      for (const particle of layer.particles) {
        if (particle.visible) {
          result.push(particle);
        }
      }
    }

    return result;
  }
}

export { ParticleProcedureRuntime };
