import type { ModName } from "../interfaces/mods";
import type {
  ModFrame,
  ModRenderDefinition,
  ModShaders,
  ModUniform,
} from "../interfaces/mod-render";
import type { ModCompanion } from "../interfaces/simulation";

export interface TypedModDefinition<O extends object> {
  name: ModName;
  defaultOptions: Readonly<O>;
  shaders: ModShaders;
  normalizeOptions(options: unknown): O;
  uniforms(options: Readonly<O>, frame: ModFrame): readonly ModUniform[];
  blend?: boolean;
  createCompanion?(options: Readonly<O>): ModCompanion;
}

/** Internal registry entry: rendering plus options and optional companion. */
export interface ModDefinition extends ModRenderDefinition {
  defaultOptions: Readonly<Record<string, unknown>>;
  normalizeOptions(options: unknown): Record<string, unknown>;
  createCompanion?(
    options: Readonly<Record<string, unknown>>,
  ): ModCompanion;
}

/** Erases the option type for registry storage; the typed contract is enforced here. */
export function defineMod<O extends object>(
  definition: TypedModDefinition<O>,
): ModDefinition {
  return definition as unknown as ModDefinition;
}
