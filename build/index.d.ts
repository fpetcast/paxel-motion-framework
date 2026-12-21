interface MotionVector2 {
  x: number;
  y: number;
}
declare class PaxelParticle {
  private _id;
  get id(): string;
  private width;
  private height;
  get size(): MotionVector2;
  private color;
  private _originalPosition;
  private _freezed;
  get isFreezed(): boolean;
  private _visible;
  get visible(): boolean;
  private _brightness;
  get brightness(): number;
  private _originalBrightness;
  private _position;
  get position(): MotionVector2;
  private _velocity;
  get velocity(): MotionVector2;
  constructor(data: {
    position: MotionVector2;
    width: number;
    height: number;
    color?: string;
    brightness?: number;
    id?: string;
  });
  setPosition(x: number, y: number): void;
  setSize(width: number, height: number): void;
  getColor(): string;
  getParsedColor(): Float32Array<ArrayBufferLike>;
  setColor(color: string): void;
  restoreOriginalPosition(): MotionVector2;
  setFreeze(freeze: boolean): void;
  setVisible(visible: boolean): void;
  setBrightness(value: number): void;
  restoreOriginalBrightness(): number;
  private getUuid;
}
type IMotionParticle = InstanceType<typeof PaxelParticle>;
interface ILayer {
  _id: string;
  name: string;
  particles: IMotionParticle[];
  lookup: Map<string, number>;
  visible: boolean;
}
interface ILayerParams {
  name: string;
  particles: IMotionParticle[];
  visible: boolean;
}
interface IAddLayerConfig {
  force?: boolean;
  loop?: boolean;
  collision?: boolean;
}
declare class Layer implements ILayer {
  _id: string;
  name: string;
  particles: PaxelParticle[];
  lookup: Map<string, number>;
  visible: boolean;
  constructor(params: ILayerParams);
  private getUuid;
}
interface GridOptions {
  rows: number;
  columns: number;
  cellSize: number;
}
interface LayerCollisionOptions {
  colliders?: string[];
  stopOnBounds?: boolean;
  destroyOnCollision?: boolean;
  loopOnCollision?: boolean;
}
/** Options accepted by the loop system at construction. */
interface LoopSystemOptions {
  loopAfterMs?: number;
}
/** Reserved for Phase 2 CPU companions; empty today. */
interface ForceSystemOptions {}
/** System-level collision options; per-layer options stay in the public API. */
interface CollisionSystemOptions {}
/**
 * Narrow view of the layer container owned by the renderer.
 * The simulation never imports controllers, only this contract.
 */
interface LayersSource {
  getAll(): Layer[];
  getParticles(filter?: {
    excludeLayers?: string[];
    includeLayers?: string[];
  }): IMotionParticle[];
}
interface SimulationContext {
  layers: LayersSource;
  canvas: HTMLCanvasElement;
  onFrame: () => void;
  grid?: GridOptions;
}
interface SimulationConfig {
  targetFPS?: number;
  maxFPS?: number;
  loop?: LoopSystemOptions;
  force?: ForceSystemOptions;
  collision?: CollisionSystemOptions;
}
type UpdatePaxelRendererConfig = Partial<Pick<PaxelRendererConfig, "canvas" | "grid" | "canExport">>;
interface PaxelRendererConfig {
  init: boolean;
  canExport: boolean;
  grid: {
    rows: number;
    columns: number;
  };
  canvas: {
    width: number;
    height: number;
  };
  defaultLayer: string;
  defaultColor?: string;
  simulation?: SimulationConfig;
}
/**
 * One pixel write in a renderer batch.
 *
 * Coordinates use the same grid convention as `putPixel(row, column, …)` and
 * must be integers. An omitted `color` falls back to the renderer default draw
 * color.
 */
interface PixelWrite {
  row: number;
  column: number;
  color?: string;
}
type ProcedureSpeed = 1 | 2 | 4;
interface ProcedureGrid {
  readonly rows: number;
  readonly columns: number;
  readonly cellSize: number;
}
interface ProcedureTime {
  readonly timeSeconds: number;
  readonly frameIndex: number;
  readonly loopDurationSeconds: number;
  readonly loopTimeSeconds: number;
  readonly loopPhase: number;
}
interface ProcedureContext {
  readonly grid: ProcedureGrid;
  readonly time: ProcedureTime;
}
interface ProcedureParticle {
  readonly id: string;
  readonly sourceId: string;
  readonly row: number;
  readonly column: number;
  readonly ordinal: number;
  readonly position: {
    readonly x: number;
    readonly y: number;
  };
  readonly size: {
    readonly x: number;
    readonly y: number;
  };
  readonly color: string;
  readonly brightness: number;
  readonly visible: boolean;
}
interface TranslateProcedureOptions {
  readonly x: number;
  readonly y: number;
}
interface OrderedDitherProcedureOptions {
  readonly palette: readonly string[];
  readonly matrix: "bayer4";
  readonly strength: number;
  readonly contrast: number;
  readonly brightness: number;
  readonly alphaThreshold: number;
}
interface OscillateProcedureOptions {
  readonly amplitudeX: number;
  readonly amplitudeY: number;
  readonly spatialPhaseX: number;
  readonly spatialPhaseY: number;
  readonly cyclesPerLoop: ProcedureSpeed;
  readonly phase: number;
  readonly snapToGrid: boolean;
}
interface NoiseDisplaceProcedureOptions {
  readonly amplitude: number;
  readonly updatesPerLoop: 8 | 16 | 32;
  readonly seed: number;
  readonly phase: number;
  readonly snapToGrid: boolean;
}
interface VisibilityPulseProcedureOptions {
  readonly cyclesPerLoop: ProcedureSpeed;
  readonly dutyCycle: number;
  readonly phase: number;
}
interface TranslateProcedureSpec {
  readonly name: "translate";
  readonly options: TranslateProcedureOptions;
}
interface OrderedDitherProcedureSpec {
  readonly name: "ordered-dither";
  readonly options: OrderedDitherProcedureOptions;
}
interface OscillateProcedureSpec {
  readonly name: "oscillate";
  readonly options: OscillateProcedureOptions;
}
interface NoiseDisplaceProcedureSpec {
  readonly name: "noise-displace";
  readonly options: NoiseDisplaceProcedureOptions;
}
interface VisibilityPulseProcedureSpec {
  readonly name: "visibility-pulse";
  readonly options: VisibilityPulseProcedureOptions;
}
interface TranslateProcedureInput {
  readonly name: "translate";
  readonly options?: Partial<TranslateProcedureOptions>;
}
interface OrderedDitherProcedureInput {
  readonly name: "ordered-dither";
  readonly options?: Partial<OrderedDitherProcedureOptions>;
}
interface OscillateProcedureInput {
  readonly name: "oscillate";
  readonly options?: Partial<OscillateProcedureOptions>;
}
interface NoiseDisplaceProcedureInput {
  readonly name: "noise-displace";
  readonly options?: Partial<NoiseDisplaceProcedureOptions>;
}
interface VisibilityPulseProcedureInput {
  readonly name: "visibility-pulse";
  readonly options?: Partial<VisibilityPulseProcedureOptions>;
}
type ParticleProcedureSpec = TranslateProcedureSpec | OrderedDitherProcedureSpec | OscillateProcedureSpec | NoiseDisplaceProcedureSpec | VisibilityPulseProcedureSpec;
type ParticleProcedureInput = TranslateProcedureInput | OrderedDitherProcedureInput | OscillateProcedureInput | NoiseDisplaceProcedureInput | VisibilityPulseProcedureInput;
type ProcedureName = ParticleProcedureSpec["name"];
/** Built-in mod options. Public, but the registry remains internal in Phase 2. */
type PalettePreset = "gameboy" | "pico8" | "cga" | "mono";
type PlainModOptions = Record<string, never>;
interface PaletteModOptions {
  preset: PalettePreset;
  colors?: string[];
  dithering: number;
}
interface LcdModOptions {
  gap: number;
}
interface CrtModOptions {
  scanlines: number;
  vignette: number;
  flicker: number;
  curvature: number;
}
interface PhosphorModOptions {
  persistenceMs: number;
  glow: number;
  maxTrailParticles: number;
}
interface ModOptionsMap {
  plain: PlainModOptions;
  palette: PaletteModOptions;
  lcd: LcdModOptions;
  crt: CrtModOptions;
  phosphor: PhosphorModOptions;
}
type ModName = keyof ModOptionsMap;
type ModOptions<K extends ModName> = Partial<ModOptionsMap[K]>;
declare class PaxelRenderer {
  private canvas;
  private config;
  private inited;
  /**
   * CONTROLLERS
   */
  private gridController;
  private layersController;
  /**
   * GRAPHICS API
   */
  private graphicsApi;
  /**
   * SIMULATION
   */
  private simulation;
  private modSelection;
  private defaultDrawColor;
  constructor(canvas: HTMLCanvasElement, config?: PaxelRendererConfig);
  init(): void;
  resize(): void;
  setBackgroundColor(color: string): void;
  private setCanvas;
  updateConfig(config: UpdatePaxelRendererConfig): void;
  private requireActiveLayer;
  drawAt(x: number, y: number, color?: string, targetLayer?: string): void;
  removeAt(x: number, y: number, targetLayer?: string): void;
  putPixel(row: number, column: number, color?: string, targetLayer?: string): void;
  /**
   * Writes several grid positions to one Layer and redraws once.
   *
   * Positions are applied in order, so a repeated integer coordinate keeps its
   * last color and does not duplicate the particle. An omitted color falls back
   * to the default draw color. An empty array does nothing: no active Layer
   * change and no draw.
   *
   * This batches write bursts, not per-frame rendering: the single redraw
   * happens after the whole array is written.
   */
  putPixels(pixels: readonly PixelWrite[], targetLayer?: string): void;
  removePixel(row: number, column: number, targetLayer?: string): void;
  /**
   * Add force to the motion mode simulation
   * @param name force name
   * @param force vector representing x and y units on grid per step
   */
  createForce(name: string, forceVector: MotionVector2): void;
  removeForce(name: string): void;
  applyForce(layerName: string, apply?: boolean): void;
  setForceOnLayer(layerName: string, forceName: string): void;
  removeForceFromLayer(layerName: string, forceName: string): void;
  /**
   * Set the time duration before simulation loops in seconds
   *
   * @param loopTime seconds before loop
   */
  setLoopDuration(loopTime: number): boolean;
  applyLoop(layerName: string, apply?: boolean): void;
  applyCollision(layerName: string, apply?: boolean): void;
  addLayer(name: string, addLayerConfig?: IAddLayerConfig): string | undefined;
  removeLayerByName(name: string): number;
  getActiveLayer(): string;
  setActiveLayer(name: string): void;
  setLayerVisibility(name: string, visible: boolean): void;
  setLayerCollision(name: string, collisionOptions: LayerCollisionOptions): void;
  getLayers(): string[];
  changeLayerOrder(name: string, index: number): void;
  clearLayer(name: string): void;
  clearAllLayers(): void;
  setFPS(fps: number): void;
  /**
   * Selects a built-in mod. The previous mod stays active on invalid input or
   * shader failure. Option updates for the active mod reuse the program.
   */
  setMod<K extends ModName>(name: K, options?: ModOptions<K>): boolean;
  /**
   * Replaces the render-only procedure chain for one layer.
   * Returns false for a missing layer or invalid options without changing the
   * previous chain. An empty array removes every procedure from the layer.
   */
  setLayerProcedures(layerName: string, chain: readonly ParticleProcedureInput[]): boolean;
  /**
   * Renders an exact fixed-step frame while playback is stopped. A backward
   * index rewinds and replays; invalid indices or running playback return false.
   */
  renderFrame(frameIndex: number): boolean;
  start(): void;
  reset(): void;
  stop(): void;
  draw(): void;
  private getCellSize;
  private getGridOptions;
}
export { type CollisionSystemOptions, type CrtModOptions, type ForceSystemOptions, type LayersSource, type LcdModOptions, type LoopSystemOptions, type ModName, type ModOptions, type ModOptionsMap, type NoiseDisplaceProcedureInput, type NoiseDisplaceProcedureOptions, type NoiseDisplaceProcedureSpec, type OrderedDitherProcedureInput, type OrderedDitherProcedureOptions, type OrderedDitherProcedureSpec, type OscillateProcedureInput, type OscillateProcedureOptions, type OscillateProcedureSpec, type PaletteModOptions, type PalettePreset, type ParticleProcedureInput, type ParticleProcedureSpec, PaxelRenderer, type PaxelRendererConfig, type PhosphorModOptions, type PixelWrite, type PlainModOptions, type ProcedureContext, type ProcedureGrid, type ProcedureName, type ProcedureParticle, type ProcedureSpeed, type ProcedureTime, type SimulationConfig, type SimulationContext, type TranslateProcedureInput, type TranslateProcedureOptions, type TranslateProcedureSpec, type UpdatePaxelRendererConfig, type VisibilityPulseProcedureInput, type VisibilityPulseProcedureOptions, type VisibilityPulseProcedureSpec };