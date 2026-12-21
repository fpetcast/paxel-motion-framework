export type ProcedureSpeed = 1 | 2 | 4;

export interface ProcedureGrid {
  readonly rows: number;
  readonly columns: number;
  readonly cellSize: number;
}

export interface ProcedureTime {
  readonly timeSeconds: number;
  readonly frameIndex: number;
  readonly loopDurationSeconds: number;
  readonly loopTimeSeconds: number;
  readonly loopPhase: number;
}

export interface ProcedureContext {
  readonly grid: ProcedureGrid;
  readonly time: ProcedureTime;
}

export interface ProcedureParticle {
  readonly id: string;
  readonly sourceId: string;
  readonly row: number;
  readonly column: number;
  readonly ordinal: number;
  readonly position: { readonly x: number; readonly y: number };
  readonly size: { readonly x: number; readonly y: number };
  readonly color: string;
  readonly brightness: number;
  readonly visible: boolean;
}

export interface TranslateProcedureOptions {
  readonly x: number;
  readonly y: number;
}

export interface OrderedDitherProcedureOptions {
  readonly palette: readonly string[];
  readonly matrix: "bayer4";
  readonly strength: number;
  readonly contrast: number;
  readonly brightness: number;
  readonly alphaThreshold: number;
}

export interface OscillateProcedureOptions {
  readonly amplitudeX: number;
  readonly amplitudeY: number;
  readonly spatialPhaseX: number;
  readonly spatialPhaseY: number;
  readonly cyclesPerLoop: ProcedureSpeed;
  readonly phase: number;
  readonly snapToGrid: boolean;
}

export interface NoiseDisplaceProcedureOptions {
  readonly amplitude: number;
  readonly updatesPerLoop: 8 | 16 | 32;
  readonly seed: number;
  readonly phase: number;
  readonly snapToGrid: boolean;
}

export interface VisibilityPulseProcedureOptions {
  readonly cyclesPerLoop: ProcedureSpeed;
  readonly dutyCycle: number;
  readonly phase: number;
}

export interface TranslateProcedureSpec {
  readonly name: "translate";
  readonly options: TranslateProcedureOptions;
}

export interface OrderedDitherProcedureSpec {
  readonly name: "ordered-dither";
  readonly options: OrderedDitherProcedureOptions;
}

export interface OscillateProcedureSpec {
  readonly name: "oscillate";
  readonly options: OscillateProcedureOptions;
}

export interface NoiseDisplaceProcedureSpec {
  readonly name: "noise-displace";
  readonly options: NoiseDisplaceProcedureOptions;
}

export interface VisibilityPulseProcedureSpec {
  readonly name: "visibility-pulse";
  readonly options: VisibilityPulseProcedureOptions;
}

export interface TranslateProcedureInput {
  readonly name: "translate";
  readonly options?: Partial<TranslateProcedureOptions>;
}

export interface OrderedDitherProcedureInput {
  readonly name: "ordered-dither";
  readonly options?: Partial<OrderedDitherProcedureOptions>;
}

export interface OscillateProcedureInput {
  readonly name: "oscillate";
  readonly options?: Partial<OscillateProcedureOptions>;
}

export interface NoiseDisplaceProcedureInput {
  readonly name: "noise-displace";
  readonly options?: Partial<NoiseDisplaceProcedureOptions>;
}

export interface VisibilityPulseProcedureInput {
  readonly name: "visibility-pulse";
  readonly options?: Partial<VisibilityPulseProcedureOptions>;
}

export type ParticleProcedureSpec =
  | TranslateProcedureSpec
  | OrderedDitherProcedureSpec
  | OscillateProcedureSpec
  | NoiseDisplaceProcedureSpec
  | VisibilityPulseProcedureSpec;

export type ParticleProcedureInput =
  | TranslateProcedureInput
  | OrderedDitherProcedureInput
  | OscillateProcedureInput
  | NoiseDisplaceProcedureInput
  | VisibilityPulseProcedureInput;

export type ProcedureName = ParticleProcedureSpec["name"];
