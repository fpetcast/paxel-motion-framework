import { describe, expect, it } from 'vitest';
import { GridController } from './grid-controller';
import { createLayer } from '../test/helpers/fixtures';

function setup(rows = 4, columns = 4, cellSize = 10) {
  const grid = new GridController({ rows, columns, cellSize });
  const layer = createLayer('main');
  grid.setLayer(layer);

  return { grid, layer };
}

describe('GridController', () => {
  it('maps a grid cell to a particle position and size', () => {
    const { grid, layer } = setup();

    grid.setCellInGrid(2, 3, '#ff0000');

    expect(layer.particles).toHaveLength(1);
    expect(layer.particles[0].position).toEqual({ x: 30, y: 20 });
    expect(layer.particles[0].size).toEqual({ x: 10, y: 10 });
    expect(layer.particles[0].getColor()).toBe('#ff0000');
  });

  it('updates an existing cell instead of duplicating it', () => {
    const { grid, layer } = setup();

    grid.setCellInGrid(1, 1, '#ffffff');
    grid.setCellInGrid(1, 1, '#000000');

    expect(layer.particles).toHaveLength(1);
    expect(layer.particles[0].getColor()).toBe('#000000');
  });

  it('maps canvas positions to grid cells', () => {
    const { grid, layer } = setup();

    grid.setCellAtPosition(30, 20, '#00ff00');

    expect(layer.particles).toHaveLength(1);
    expect(layer.particles[0].position).toEqual({ x: 30, y: 20 });
  });

  it('removes a cell and keeps the lookup consistent after the swap', () => {
    const { grid, layer } = setup();

    grid.setCellInGrid(0, 0, '#111111');
    grid.setCellInGrid(0, 1, '#222222');
    grid.setCellInGrid(0, 2, '#333333');

    expect(grid.removeCell(0, 1)).toBe(true);
    expect(layer.particles).toHaveLength(2);

    grid.setCellInGrid(0, 2, '#444444');

    expect(layer.particles).toHaveLength(2);
    expect(layer.particles.some((particle) => particle.getColor() === '#444444')).toBe(true);
    expect(grid.removeCell(0, 1)).toBe(false);
  });
});
