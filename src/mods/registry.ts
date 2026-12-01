import type { ModName } from "../interfaces/mods";
import type { ModDefinition } from "./definition";
import { plainMod } from "./plain";
import { paletteMod } from "./palette";
import { lcdMod } from "./lcd";
import { crtMod } from "./crt";
import { phosphorMod } from "./phosphor";

const BUILTIN_MODS: readonly ModDefinition[] = [
  plainMod,
  paletteMod,
  lcdMod,
  crtMod,
  phosphorMod,
];

class ModRegistry {
  private definitions = new Map<string, ModDefinition>();

  constructor(definitions: readonly ModDefinition[] = BUILTIN_MODS) {
    definitions.forEach((definition) => {
      this.definitions.set(definition.name, definition);
    });
  }

  get(name: string): ModDefinition | undefined {
    return this.definitions.get(name);
  }

  names(): ModName[] {
    return [...this.definitions.keys()] as ModName[];
  }
}

export { ModRegistry };
