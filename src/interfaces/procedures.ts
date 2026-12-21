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

export interface TranslateProcedureSpec {
  readonly name: "translate";
  readonly options: {
    readonly x: number;
    readonly y: number;
  };
}

export interface OrderedDitherProcedureSpec {
  readonly name: "ordered-dither";
  readonly options: {
    readonly palette: readonly string[];
    readonly matrix: "bayer4";
    readonly strength: number;
    readonly contrast: number;
    readonly brightness: number;
    readonly alphaThreshold: number;
  };
}

export interface OscillateProcedureSpec {
  readonly name: "oscillate";
  readonly options: {
    readonly amplitudeX: number;
    readonly amplitudeY: number;
    readonly spatialPhaseX: number;
    readonly spatialPhaseY: number;
    readonly cyclesPerLoop: ProcedureSpeed;
    readonly phase: number;
    readonly snapToGrid: boolean;
  };
}

export interface NoiseDisplaceProcedureSpec {
  readonly name: "noise-displace";
  readonly options: {
    readonly amplitude: number;
    readonly updatesPerLoop: 8 | 16 | 32;
    readonly seed: number;
    readonly phase: number;
    readonly snapToGrid: boolean;
  };
}

export interface VisibilityPulseProcedureSpec {
  readonly name: "visibility-pulse";
  readonly options: {
    readonly cyclesPerLoop: ProcedureSpeed;
    readonly dutyCycle: number;
    readonly phase: number;
  };
}

export type ParticleProcedureSpec =
  | TranslateProcedureSpec
  | OrderedDitherProcedureSpec
  | OscillateProcedureSpec
  | NoiseDisplaceProcedureSpec
  | VisibilityPulseProcedureSpec;

export type ProcedureName = ParticleProcedureSpec["name"];
