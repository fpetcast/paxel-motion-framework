export function numberOption(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  name: string,
): number {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number`);
  }

  return Math.min(max, Math.max(min, value));
}

export function integerOption(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  name: string,
): number {
  return Math.round(numberOption(value, fallback, min, max, name));
}
