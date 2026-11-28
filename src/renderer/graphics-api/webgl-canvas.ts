import { GraphicsApi, GraphicsApiOptions, GraphicsApiType } from "../../interfaces/graphics-api";
import { GridOptions } from "../../interfaces/grid";
import { PaxelParticle } from "../../entities/particle";
import { plainShader } from "../../mods/plain/shaders";
import { createGraphicProgram, createOrthoMatrix, parseColorRGBA, resizeCanvasToDisplaySize } from "../../utils/webgl";
import { error } from "../../utils/log";
import { createInstanceData } from "./instance-data";

class WebGlCanvasApi implements GraphicsApi<"webgl"> {
  private gl: WebGL2RenderingContext;
  private renderPixelProgram: WebGLProgram | null;
  private vao: WebGLVertexArrayObject;
  private quadVBO: WebGLBuffer;
  private posVBO: WebGLBuffer;
  private colVBO: WebGLBuffer;
  private sizeVBO: WebGLBuffer;
  private brightnessVBO: WebGLBuffer;
  private uProjectionMatrix: WebGLUniformLocation;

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

    const { fragment, vertex } = plainShader;
    this.renderPixelProgram = createGraphicProgram(this.gl, {
      vertex,
      fragment
    })

    this.createBuffers();

    this.bindBuffers();

    this._inited = true;
  }

  draw(
    gridOptions: GridOptions,
    cells: PaxelParticle[],
  ) {
    const gl = this.gl;

    // Setup viewport e clear
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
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

    // Set uniforms
    // Matrix
    const { cellSize, rows, columns } = gridOptions;
    const gridWidth = cellSize * columns;
    const gridHeight = cellSize * rows;
    const orthoMatrix = this.getOrtographicMatrix(gridWidth, gridHeight);
    this.gl.uniformMatrix4fv(this.uProjectionMatrix, false, orthoMatrix);

    // Draw all instances
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cells.length);
    gl.bindVertexArray(null);
  }

  resize() {
    resizeCanvasToDisplaySize(this.gl.canvas as HTMLCanvasElement);
    this.gl.viewport(0, 0, this.gl.canvas.width, this.gl.canvas.height);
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
    if (!this.renderPixelProgram) {
      return;
    }
    this.vao = this.gl.createVertexArray()!;
    this.quadVBO = this.gl.createBuffer()!;
    this.posVBO = this.gl.createBuffer()!;
    this.colVBO = this.gl.createBuffer()!;
    this.sizeVBO = this.gl.createBuffer()!;
    this.brightnessVBO = this.gl.createBuffer()!;

    this.uProjectionMatrix = this.gl.getUniformLocation(this.renderPixelProgram, "u_projection")!;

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