import { GraphicsApi, GraphicsApiOptions, GraphicsApiType } from "../../interfaces/graphics-api";
import { GridOptions } from "../../interfaces/grid";
import { PaxelParticle } from "../../entities/particle";
import { plainMod } from "../../mods/plain";
import type {
  ModRenderDefinition,
  ModFrame,
  ModRenderSelection,
  ModUniform,
} from "../../interfaces/mod-render";
import { createGraphicProgram, createOrthoMatrix, parseColorRGBA, resizeCanvasToDisplaySize } from "../../utils/webgl";
import { error } from "../../utils/log";
import { createInstanceData } from "./instance-data";

class WebGlCanvasApi implements GraphicsApi<"webgl"> {
  private gl: WebGL2RenderingContext;
  private renderPixelProgram: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject;
  private quadVBO: WebGLBuffer;
  private posVBO: WebGLBuffer;
  private colVBO: WebGLBuffer;
  private sizeVBO: WebGLBuffer;
  private brightnessVBO: WebGLBuffer;
  private uProjectionMatrix: WebGLUniformLocation | null = null;
  private uTime: WebGLUniformLocation | null = null;
  private uResolution: WebGLUniformLocation | null = null;

  private activeDefinition: ModRenderDefinition;
  private modUniformLocations = new Map<string, WebGLUniformLocation>();

  public type: GraphicsApiType = "webgl";

  private _inited: boolean = false;
  get inited() {
    return this._inited;
  }

  public canExport: boolean = false;
  public backgroundColor: string = "";

  constructor(
    private canvas: HTMLCanvasElement,
    private options: GraphicsApiOptions,
  ) {
    this.canExport = this.options.canExport;

    this.initWebGlContext();
    this.createBuffers();

    if (!this.setMod(plainMod, plainMod.normalizeOptions({}))) {
      throw new Error("Cannot initialize the plain mod");
    }

    this.bindBuffers();
    this._inited = true;
  }

  setMod(
    definition: ModRenderDefinition,
    options: Readonly<Record<string, unknown>>,
  ): boolean {
    if (this.activeDefinition?.name === definition.name) {
      return true;
    }

    let program: WebGLProgram;

    try {
      program = createGraphicProgram(this.gl, definition.shaders);
    } catch (cause) {
      error(
        "Cannot apply mod:",
        definition.name,
        cause instanceof Error ? cause.message : cause,
      );
      return false;
    }

    const previousProgram = this.renderPixelProgram;
    const projection = this.gl.getUniformLocation(program, "u_projection");
    const time = this.gl.getUniformLocation(program, "u_time");
    const resolution = this.gl.getUniformLocation(program, "u_resolution");
    const sampleFrame: ModFrame = {
      timeSeconds: 0,
      resolution: {
        x: this.gl.drawingBufferWidth,
        y: this.gl.drawingBufferHeight,
      },
    };
    const uniformLocations = new Map<string, WebGLUniformLocation>();

    definition.uniforms(options, sampleFrame).forEach((uniform) => {
      const location = this.gl.getUniformLocation(program, uniform.name);

      if (location !== null) {
        uniformLocations.set(uniform.name, location);
      }
    });

    this.renderPixelProgram = program;
    this.uProjectionMatrix = projection;
    this.uTime = time;
    this.uResolution = resolution;
    this.modUniformLocations = uniformLocations;
    this.activeDefinition = definition;

    if (previousProgram) {
      this.gl.deleteProgram(previousProgram);
    }

    return true;
  }

  draw(
    gridOptions: GridOptions,
    cells: PaxelParticle[],
    timeSeconds: number,
    mod: ModRenderSelection,
  ) {
    const gl = this.gl;

    // Setup viewport e clear
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    if (this.backgroundColor) {
      const [r, g, b, a] = parseColorRGBA(this.backgroundColor);
      gl.clearColor(r, g, b, a);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Typed arrays for gpu
    const { positions, colors, sizes, brightnesses } = createInstanceData(cells);

    // Update buffer GPU
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVBO);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colVBO);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeVBO);
    gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.brightnessVBO);
    gl.bufferData(gl.ARRAY_BUFFER, brightnesses, gl.DYNAMIC_DRAW);

    gl.useProgram(this.renderPixelProgram);

    // Common uniforms
    const { cellSize, rows, columns } = gridOptions;
    const gridWidth = cellSize * columns;
    const gridHeight = cellSize * rows;
    const orthoMatrix = this.getOrtographicMatrix(gridWidth, gridHeight);

    if (this.uProjectionMatrix !== null) {
      gl.uniformMatrix4fv(this.uProjectionMatrix, false, orthoMatrix);
    }

    if (this.uTime !== null) {
      gl.uniform1f(this.uTime, timeSeconds);
    }

    if (this.uResolution !== null) {
      gl.uniform2f(this.uResolution, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }

    this.applyModUniforms(mod, timeSeconds);
    this.applyRenderState(mod.definition);

    // Draw all instances
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cells.length);
    gl.bindVertexArray(null);
  }

  resize() {
    resizeCanvasToDisplaySize(this.gl.canvas as HTMLCanvasElement);
    this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
  }

  private applyModUniforms(mod: ModRenderSelection, timeSeconds: number) {
    const frame: ModFrame = {
      timeSeconds,
      resolution: {
        x: this.gl.drawingBufferWidth,
        y: this.gl.drawingBufferHeight,
      },
    };
    const uniforms = mod.definition.uniforms(mod.options, frame);

    uniforms.forEach((uniform) => {
      const location = this.modUniformLocations.get(uniform.name);

      if (!location) {
        return;
      }

      this.applyUniform(uniform, location);
    });
  }

  private applyUniform(uniform: ModUniform, location: WebGLUniformLocation) {
    const gl = this.gl;

    switch (uniform.type) {
      case "1f":
        gl.uniform1f(location, uniform.value);
        break;
      case "2f":
        gl.uniform2f(location, uniform.value[0], uniform.value[1]);
        break;
      case "3f":
        gl.uniform3f(location, uniform.value[0], uniform.value[1], uniform.value[2]);
        break;
      case "4f":
        gl.uniform4f(
          location,
          uniform.value[0],
          uniform.value[1],
          uniform.value[2],
          uniform.value[3],
        );
        break;
      case "4fv":
        gl.uniform4fv(location, uniform.value);
        break;
    }
  }

  private applyRenderState(definition: ModRenderDefinition) {
    if (definition.blend) {
      this.gl.enable(this.gl.BLEND);
      this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
      return;
    }

    this.gl.disable(this.gl.BLEND);
  }

  private initWebGlContext() {
    this.gl = this.canvas.getContext("webgl2",
      {
        alpha: true,
        preserveDrawingBuffer: this.canExport,
      }
    ) as WebGL2RenderingContext;

    if (!this.gl) {
      error('Cannot initialize webgl context');
    }

    this.gl.clearColor(0.0, 0.0, 0.0, 0.0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);

    this.resize();
  }

  private getOrtographicMatrix(width: number, height: number) {
    return createOrthoMatrix(
      0, width, height, 0
    )
  }

  private createBuffers() {
    this.vao = this.gl.createVertexArray()!;
    this.quadVBO = this.gl.createBuffer()!;
    this.posVBO = this.gl.createBuffer()!;
    this.colVBO = this.gl.createBuffer()!;
    this.sizeVBO = this.gl.createBuffer()!;
    this.brightnessVBO = this.gl.createBuffer()!;
  }

  private bindBuffers() {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);

    // Quad base (2D unit square)
    const quadVerts = new Float32Array([
      0, 0, 1, 0, 0, 1,
      1, 0, 1, 1, 0, 1
    ]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVBO);
    gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Buffer offsets (per istanza)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posVBO);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    // Buffer colors (per instance)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colVBO);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    // Buffer sizes (per instance)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeVBO);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(3, 1);

    // Buffer brightness (per instance)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.brightnessVBO);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(4, 1);

    gl.bindVertexArray(null);
  }
}

export type IWebGlCanvasApi = InstanceType<typeof WebGlCanvasApi>;
export { WebGlCanvasApi }
