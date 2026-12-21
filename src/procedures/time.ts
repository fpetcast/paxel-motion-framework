export function normalizePhase(value: number): number {
  return ((value % 1) + 1) % 1;
}
