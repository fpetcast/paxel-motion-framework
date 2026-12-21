import type {
  ParticleProcedureSpec,
  ProcedureContext,
  ProcedureParticle,
  ProcedureSpeed,
} from "../interfaces/procedures";

export interface ParticleProcedureDefinition<O extends object = Record<string, unknown>> {
  readonly name: ParticleProcedureSpec["name"];
  readonly timeDependent: boolean;
  normalizeOptions(input: Readonly<Record<string, unknown>>): O;
  evaluate(
    input: readonly ProcedureParticle[],
    options: Readonly<O>,
    context: ProcedureContext,
  ): readonly ProcedureParticle[];
}

export interface NormalizedProcedure {
  readonly spec: ParticleProcedureSpec;
  readonly definition: ParticleProcedureDefinition;
  readonly options: Readonly<Record<string, unknown>>;
}

export const PROCEDURE_SPEEDS: readonly ProcedureSpeed[] = [1, 2, 4];
export const PROCEDURE_UPDATES: readonly (8 | 16 | 32)[] = [8, 16, 32];

export function defineProcedure<O extends object>(
  definition: ParticleProcedureDefinition<O>,
): ParticleProcedureDefinition {
  return definition as unknown as ParticleProcedureDefinition;
}
