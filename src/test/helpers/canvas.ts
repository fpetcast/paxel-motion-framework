/**
 * Minimal canvas stand-in: the simulation and collision code only read the
 * backing-store size, so a plain object is enough for headless tests.
 */
export function createCanvas(width = 100, height = 100): HTMLCanvasElement {
  return { width, height } as HTMLCanvasElement;
}
