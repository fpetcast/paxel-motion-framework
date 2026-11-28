import { vi, type Mock } from 'vitest';
import { LayersController } from '../../controllers/layers-controller';
import { SimulationConfig } from '../../interfaces/simulation';
import { Simulation } from '../../simulation/simulation';
import { createCanvas } from './canvas';

type CreateSimulationOptions = {
  layers?: LayersController;
  width?: number;
  height?: number;
  config?: SimulationConfig;
};

type CreatedSimulation = {
  simulation: Simulation;
  layers: LayersController;
  canvas: HTMLCanvasElement;
  onFrame: Mock;
};

export function createSimulation(options: CreateSimulationOptions = {}): CreatedSimulation {
  const layers = options.layers ?? new LayersController();
  const canvas = createCanvas(options.width ?? 640, options.height ?? 640);
  const onFrame = vi.fn();

  const simulation = new Simulation(
    { layers, canvas, onFrame },
    options.config,
  );

  return { simulation, layers, canvas, onFrame };
}
