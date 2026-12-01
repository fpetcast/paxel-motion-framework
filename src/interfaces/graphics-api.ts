import { PaxelParticle } from "../entities/particle";
import { GridOptions } from "./grid";
import type { ModRenderDefinition, ModRenderSelection } from "./mod-render";

export type GraphicsApiType = "webgl"
export interface GraphicsApi<T extends GraphicsApiType> {
  type: T,
  inited: boolean,
  canExport: boolean,
  backgroundColor: string,
  setMod: (
    definition: ModRenderDefinition,
    options: Readonly<Record<string, unknown>>,
  ) => boolean,
  draw: (
    gridOptions: GridOptions,
    cells: PaxelParticle[],
    timeSeconds: number,
    mod: ModRenderSelection,
  ) => void,
  resize: () => void,
}

export interface GraphicsApiOptions {
  canExport: boolean,
  backgroundColor?: string,
}

export interface ProgramAttribute {
  location: number,
  name: string,
  buffer: WebGLBuffer
}