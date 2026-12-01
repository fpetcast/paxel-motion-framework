import { defineMod } from "../definition";
import { plainShader } from "./shaders";

export const plainMod = defineMod({
  name: "plain",
  defaultOptions: {},
  shaders: plainShader,
  normalizeOptions: () => ({}),
  uniforms: () => [],
});
