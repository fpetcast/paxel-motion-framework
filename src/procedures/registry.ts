import type { ParticleProcedureSpec } from "../interfaces/procedures";
import { BUILTIN_PROCEDURES } from "./builtins";
import {
  type NormalizedProcedure,
  type ParticleProcedureDefinition,
} from "./definition";
import { optionsRecord } from "./options";

const MAX_CHAIN_LENGTH = 4;

class ProcedureRegistry {
  private readonly definitions = new Map<string, ParticleProcedureDefinition>();

  constructor(definitions: readonly ParticleProcedureDefinition[] = BUILTIN_PROCEDURES) {
    definitions.forEach((definition) => {
      this.definitions.set(definition.name, definition);
    });
  }

  get(name: string): ParticleProcedureDefinition | undefined {
    return this.definitions.get(name);
  }

  normalizeChain(input: unknown): readonly NormalizedProcedure[] {
    if (!Array.isArray(input)) {
      throw new Error("procedure chain must be an array");
    }

    if (input.length > MAX_CHAIN_LENGTH) {
      throw new Error(`procedure chain cannot exceed ${MAX_CHAIN_LENGTH} stages`);
    }

    return input.map((raw, index) => this.normalizeStage(raw, index));
  }

  private normalizeStage(raw: unknown, index: number): NormalizedProcedure {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new Error(`procedure stage ${index} must be an object`);
    }

    const entry = raw as Record<string, unknown>;
    const name = entry.name;

    if (typeof name !== "string") {
      throw new Error(`procedure stage ${index}.name must be a string`);
    }

    const definition = this.definitions.get(name);

    if (!definition) {
      throw new Error(`unknown procedure: ${name}`);
    }

    const options = definition.normalizeOptions(
      optionsRecord(entry.options, `procedure ${name}`),
    );
    const spec = {
      name: definition.name,
      options,
    } as unknown as ParticleProcedureSpec;

    return { spec, definition, options };
  }
}

export { ProcedureRegistry, MAX_CHAIN_LENGTH };
