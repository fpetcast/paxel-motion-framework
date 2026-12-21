import { GridController } from "../controllers/grid-controller";
import { LayersController } from "../controllers/layers-controller";
import { UpdatePaxelRendererConfig, type PaxelRendererConfig, type PixelWrite } from "../interfaces/renderer";
import { type MotionVector2 } from "../interfaces/particle";
import { GraphicsApi, GraphicsApiType } from "../interfaces/graphics-api";
import { WebGlCanvasApi } from "./graphics-api/webgl-canvas";
import { GridOptions } from "../interfaces/grid";
import { LayerCollisionOptions } from "../interfaces/systems";
import { IAddLayerConfig } from "../interfaces/layers";
import { Simulation } from "../simulation/simulation";
import { ModSelection } from "../mods/selection";
import type { ModName, ModOptions } from "../interfaces/mods";
import type { ParticleProcedureInput } from "../interfaces/procedures";
import { error, warn } from "../utils/log";

class PaxelRenderer {
  private inited: boolean = false;

  /**
   * CONTROLLERS
  */
  private gridController: GridController;
  private layersController: LayersController;

  /**
   * GRAPHICS API
  */
  private graphicsApi: GraphicsApi<GraphicsApiType>;

  /**
   * SIMULATION
   */
  private simulation: Simulation;
  private modSelection = new ModSelection();

  private defaultDrawColor = "#000000"

  constructor(
    private canvas: HTMLCanvasElement,
    private config: PaxelRendererConfig = {
      canvas: {
        width: 640,
        height: 640,
      },
      grid: {
        rows: 32,
        columns: 32,
      },
      defaultLayer: "layer-1",
      init: true,
      canExport: true,
    }
  ) {
    this.layersController = new LayersController();
    this.simulation = new Simulation(
      {
        layers: this.layersController,
        canvas: this.canvas,
        onFrame: () => this.draw(),
        grid: this.getGridOptions(),
      },
      this.config.simulation,
    );

    if (this.config.init) {
      this.init();
    }
  }

  //#region LIBRARY API 
  //#region INIT
  init() {
    if (this.inited) {
      warn('Paxel Renderer yet inited!');
      return;
    }

    this.setCanvas();

    this.graphicsApi = new WebGlCanvasApi(
      this.canvas,
      {
        canExport: this.config.canExport
      }
    );

    if (this.graphicsApi.inited) {
      const activeMod = this.modSelection.active;

      if (!this.graphicsApi.setMod(activeMod.definition, activeMod.options)) {
        error("Cannot apply the selected mod:", activeMod.name);
        return;
      }

      const gridOptions: GridOptions = this.getGridOptions();
      this.simulation.setGridOptions(gridOptions);
      this.gridController = new GridController(gridOptions);

      const firstLayer = this.layersController.getByIndex(0);
      if (firstLayer) {
        this.gridController.setLayer(firstLayer);
      }

      this.addLayer(this.config.defaultLayer);

      if (this.config?.defaultColor) {
        this.defaultDrawColor = this.config.defaultColor;
      }

      this.inited = true;
    }
  }
  //#endregion


  //#region CANVAS
  resize() {
    this.graphicsApi.resize();
    this.simulation.setGridOptions(this.getGridOptions());
    if (this.inited) {
      this.draw();
    }
  }

  setBackgroundColor(color: string) {
    this.graphicsApi.backgroundColor = color;
    this.draw();
  }

  private setCanvas() {
    const canvasWidth = this.config.canvas.width;
    const canvasHeight = this.config.canvas.height;

    this.canvas.style.width = `${canvasWidth}px`;
    this.canvas.style.height = `${canvasHeight}px`;

    const dpr = window.devicePixelRatio || 1;
    const cssW = canvasWidth;
    const cssH = canvasHeight;
    this.canvas.width = cssW * dpr;
    this.canvas.height = cssH * dpr;
  }
  //#endregion


  //#region CONFIG
  updateConfig(config: UpdatePaxelRendererConfig) {
    if (config.canvas !== undefined) {
      this.config.canvas = config.canvas;
      this.setCanvas();
      this.simulation.setGridOptions(this.getGridOptions());
    }

    if (config.grid !== undefined) {
      this.config.grid = config.grid;
      const gridOptions: GridOptions = this.getGridOptions();
      this.simulation.setGridOptions(gridOptions);
      this.gridController.setGridOptions(gridOptions);
      this.layersController.resizeParticles(gridOptions.cellSize, gridOptions.cellSize);
      this.draw();
    }

    if (config.canExport !== undefined) {
      this.config.canExport = config.canExport;
      this.graphicsApi.canExport = config.canExport;
    }
  }
  //#endregion


  //#region DRAW
  private requireActiveLayer() {
    if (!this.gridController) {
      throw new TypeError("Grid is not initialized");
    }

    if (!this.gridController.getLayer()) {
      throw new Error("No active layer");
    }
  }

  drawAt(
    x: number,
    y: number,
    color?: string,
    targetLayer?: string
  ) {
    if (targetLayer) {
      this.setActiveLayer(targetLayer);
    }

    this.requireActiveLayer();
    const drawColor = color ?? this.defaultDrawColor;
    this.gridController.setCellAtPosition(x, y, drawColor);
    this.draw();
  }

  removeAt(
    x: number,
    y: number,
    targetLayer?: string
  ) {
    if (targetLayer) {
      this.setActiveLayer(targetLayer);
    }

    this.requireActiveLayer();
    this.gridController.removeCellAtPosition(x, y);
    this.draw();
  }

  putPixel(
    row: number,
    column: number,
    color?: string,
    targetLayer?: string
  ) {
    if (targetLayer) {
      this.setActiveLayer(targetLayer);
    }

    this.requireActiveLayer();
    const drawColor = color ?? this.defaultDrawColor;
    this.gridController.setCellInGrid(row, column, drawColor);
    this.draw();
  }

  /**
   * Writes several grid positions to one Layer and redraws once.
   *
   * Positions are applied in order, so a repeated integer coordinate keeps its
   * last color and does not duplicate the particle. An omitted color falls back
   * to the default draw color. An empty array does nothing: no active Layer
   * change and no draw.
   *
   * This batches write bursts, not per-frame rendering: the single redraw
   * happens after the whole array is written.
   */
  putPixels(
    pixels: readonly PixelWrite[],
    targetLayer?: string
  ) {
    if (pixels.length === 0) {
      return;
    }

    pixels.forEach((pixel, index) => {
      if (
        !pixel ||
        !Number.isInteger(pixel.row) ||
        !Number.isInteger(pixel.column)
      ) {
        throw new TypeError(
          `Pixel write ${index} must have integer row and column`
        );
      }
    });

    if (targetLayer) {
      this.setActiveLayer(targetLayer);
    }

    this.requireActiveLayer();

    for (const pixel of pixels) {
      const drawColor = pixel.color ?? this.defaultDrawColor;
      this.gridController.setCellInGrid(pixel.row, pixel.column, drawColor);
    }

    this.draw();
  }

  removePixel(
    row: number,
    column: number,
    targetLayer?: string
  ) {
    if (targetLayer) {
      this.setActiveLayer(targetLayer);
    }

    this.requireActiveLayer();
    this.gridController.removeCell(row, column);
    this.draw();
  }
  //#endregion


  //#region PHYSICS 
  /**
   * Add force to the motion mode simulation
   * @param name force name
   * @param force vector representing x and y units on grid per step
   */
  createForce(
    name: string,
    forceVector: MotionVector2,
  ) {
    this.simulation.forceSystem.upsertForce(name, forceVector);
  }

  removeForce(name: string) {
    this.simulation.forceSystem.removeForce(name);
  }

  applyForce(layerName: string, apply: boolean = true) {
    const layer = this.layersController.getByName(layerName);

    if (!layer) {
      error('Cannot apply force to layer: ', layerName);
      return;
    }

    this.simulation.forceSystem.apply(layer, apply);
  }

  setForceOnLayer(layerName: string, forceName: string) {
    const layer = this.layersController.getByName(layerName);

    if (layer) {
      this.simulation.forceSystem.addForceToLayer(layer, forceName);
    }
  }

  removeForceFromLayer(layerName: string, forceName: string) {
    const layer = this.layersController.getByName(layerName);

    if (layer) {
      this.simulation.forceSystem.removeForceFromLayer(layer, forceName);
    }
  }

  /**
   * Set the time duration before simulation loops in seconds
   * 
   * @param loopTime seconds before loop
   */
  setLoopDuration(
    loopTime: number
  ): boolean {
    return this.simulation.setLoopDuration(loopTime);
  }

  applyLoop(layerName: string, apply: boolean = true) {
    const layer = this.layersController.getByName(layerName);

    if (!layer) {
      error('Cannot apply loop to layer: ', layerName);
      return;
    }

    this.simulation.loopSystem.apply(layer, apply);
  }

  applyCollision(layerName: string, apply: boolean = true) {
    const layer = this.layersController.getByName(layerName);

    if (!layer) {
      error('Cannot apply collision to layer: ', layerName);
      return;
    }

    this.simulation.collisionSystem.apply(layer, apply);
  }
  //#endregion


  //#region LAYERS
  addLayer(name: string, addLayerConfig: IAddLayerConfig = {
    force: true,
    loop: true,
    collision: true,
  }) {
    if (!name) {
      warn("Cannot add layer with invalid name: ", name);
      return;
    }

    const existingLayer = this.layersController.getByName(name);
    if (!!existingLayer) {
      warn("Cannot add layer with name of existing layer: ", name);
      return;
    }

    const layer = this.layersController.create(name);

    if (this.gridController && !this.gridController.getLayer()) {
      this.gridController.setLayer(this.layersController.getByIndex(0));
    }

    const { force, loop, collision } = addLayerConfig;

    if (force !== undefined) {
      this.simulation.forceSystem.apply(layer, force);
    }

    if (loop !== undefined) {
      this.simulation.loopSystem.apply(layer, loop);
    }

    if (collision !== undefined) {
      this.simulation.collisionSystem.apply(layer, collision);
    }

    return name;
  }

  removeLayerByName(name: string) {
    const layer = this.layersController.getByName(name);
    const removed = this.layersController.drop(name);

    if (removed < 0 || !layer) {
      return removed;
    }

    this.simulation.forgetLayer(layer);

    if (this.gridController && this.gridController.getLayer() === layer) {
      const nextLayer = this.layersController.getByIndex(0);
      if (nextLayer) {
        this.gridController.setLayer(nextLayer);
      } else {
        this.gridController.clearLayer();
      }
    }

    this.draw();

    return removed;
  }

  getActiveLayer() {
    const activeLayer = this.gridController?.getLayer();
    return activeLayer?.name ?? "";
  }

  setActiveLayer(name: string) {
    const layer = this.layersController.getByName(name);

    if (layer) {
      this.gridController.setLayer(layer);
    }
  }

  setLayerVisibility(name: string, visible: boolean) {
    this.layersController.setVisible(name, visible);
    this.draw();
  }

  setLayerCollision(name: string, collisionOptions: LayerCollisionOptions) {
    const layer = this.layersController.getByName(name);

    if (layer) {
      this.simulation.collisionSystem.setLayerCollisionOptions(layer, collisionOptions);
    }
  }

  getLayers() {
    return this.layersController.list();
  }

  changeLayerOrder(name: string, index: number) {
    this.layersController.changeOrder(name, index);
    this.draw();
  }

  clearLayer(name: string) {
    this.layersController.clear(name);
    this.draw();
  }

  clearAllLayers() {
    this.layersController.clearAll();
    this.draw();
  }
  //#endregion


  //#region MOTION
  setFPS(fps: number) {
    this.simulation.setFPS(fps);
  }

  /**
   * Selects a built-in mod. The previous mod stays active on invalid input or
   * shader failure. Option updates for the active mod reuse the program.
   */
  setMod<K extends ModName>(name: K, options?: ModOptions<K>): boolean {
    const selection = this.modSelection.prepare(name, options);

    if (!selection) {
      return false;
    }

    if (
      this.graphicsApi &&
      !this.graphicsApi.setMod(selection.definition, selection.options)
    ) {
      return false;
    }

    if (selection.changed) {
      const companion = selection.definition.createCompanion
        ? selection.definition.createCompanion(selection.options)
        : null;
      this.simulation.setModCompanion(companion);
    } else {
      this.simulation.configureModCompanion(selection.options);
    }

    this.modSelection.commit(selection);
    this.draw();

    return true;
  }

  /**
   * Replaces the render-only procedure chain for one layer.
   * Returns false for a missing layer or invalid options without changing the
   * previous chain. An empty array removes every procedure from the layer.
   */
  setLayerProcedures(
    layerName: string,
    chain: readonly ParticleProcedureInput[],
  ): boolean {
    const layer = this.layersController.getByName(layerName);

    if (!layer) {
      error("Cannot apply procedures to missing layer:", layerName);
      return false;
    }

    if (!this.simulation.setLayerProcedures(layer, chain)) {
      return false;
    }

    this.draw();
    return true;
  }

  /**
   * Renders an exact fixed-step frame while playback is stopped. A backward
   * index rewinds and replays; invalid indices or running playback return false.
   */
  renderFrame(frameIndex: number): boolean {
    return this.simulation.renderFrame(frameIndex);
  }

  start() {
    this.simulation.start();
  }

  reset() {
    this.simulation.reset();
  }

  stop() {
    this.simulation.stop();
  }
  //#endregion
  //#endregion


  //#region DRAW PIPELINE
  draw() {
    if (!this.graphicsApi) {
      return;
    }

    this.graphicsApi.draw(
      this.getGridOptions(),
      [
        ...this.simulation.modRenderParticles,
        ...this.simulation.getRenderParticles(),
      ],
      this.simulation.playbackTimeSeconds,
      this.modSelection.active,
    );
  }
  //#endregion


  //#region UTILS
  private getCellSize() {
    return Math.floor(this.canvas.width / this.config.grid.columns);
  }

  private getGridOptions() {
    return {
      rows: this.config.grid.rows,
      columns: this.config.grid.columns,
      cellSize: this.getCellSize(),
    }
  }
  //#endregion
}

export { PaxelRenderer }
