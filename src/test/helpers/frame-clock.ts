import { vi } from 'vitest';

type FrameCallback = (time: number) => void;

/**
 * Deterministic replacement for the browser frame clock.
 *
 * The test owns time: `advance(ms)` moves `performance.now` forward and runs
 * every frame already scheduled. Callbacks scheduled during a frame wait for
 * the next `advance`, which mirrors a real rAF.
 */
export function installFrameClock() {
  let now = 0;
  let nextId = 0;
  const queue = new Map<number, FrameCallback>();

  vi.stubGlobal('requestAnimationFrame', (callback: FrameCallback) => {
    const id = ++nextId;
    queue.set(id, callback);
    return id;
  });

  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    queue.delete(id);
  });

  vi.spyOn(performance, 'now').mockImplementation(() => now);

  return {
    get now() {
      return now;
    },
    get pendingFrames() {
      return queue.size;
    },
    advance(ms: number) {
      now += ms;
      const pending = [...queue.values()];
      queue.clear();
      pending.forEach((callback) => callback(now));
    },
  };
}
