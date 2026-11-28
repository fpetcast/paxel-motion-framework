import type { ModName } from "../interfaces/mods";
import type { ModDefinition } from "./definition";
import { error } from "../utils/log";
import { ModRegistry } from "./registry";

export interface ModSelectionResult {
  name: ModName;
  definition: ModDefinition;
  options: Readonly<Record<string, unknown>>;
  changed: boolean;
}

class ModSelection {
  private activeName: ModName;
  private activeOptions: Readonly<Record<string, unknown>>;

  constructor(private registry: ModRegistry = new ModRegistry()) {
    const plain = this.registry.get("plain");

    if (!plain) {
      throw new Error("The plain mod must be registered");
    }

    this.activeName = "plain";
    this.activeOptions = plain.normalizeOptions({});
  }

  get active() {
    const definition = this.registry.get(this.activeName);

    if (!definition) {
      throw new Error(`The active mod is not registered: ${this.activeName}`);
    }

    return {
      name: this.activeName,
      definition,
      options: this.activeOptions,
    };
  }

  prepare(name: string, partial?: unknown): ModSelectionResult | undefined {
    if (
      partial !== undefined &&
      (typeof partial !== "object" || partial === null || Array.isArray(partial))
    ) {
      error("Invalid options for mod:", name);
      return undefined;
    }

    const definition = this.registry.get(name);

    if (!definition) {
      error("Cannot find mod:", name);
      return undefined;
    }

    const base = definition.name === this.activeName
      ? this.activeOptions
      : definition.defaultOptions;

    try {
      const options = definition.normalizeOptions({
        ...base,
        ...(partial ?? {}),
      });

      return {
        name: definition.name,
        definition,
        options,
        changed: definition.name !== this.activeName,
      };
    } catch (cause) {
      error(
        "Invalid options for mod:",
        name,
        cause instanceof Error ? cause.message : cause,
      );
      return undefined;
    }
  }

  commit(selection: ModSelectionResult) {
    this.activeName = selection.name;
    this.activeOptions = selection.options;
  }
}

export { ModSelection };
