/// <reference lib="webworker" />
import { nest, type NestInput } from './nest';

/** Runs the nesting search off the UI thread; posts every better layout, then the final one. */
self.onmessage = (e: MessageEvent<{ input: NestInput; timeMs: number }>) => {
  const { input, timeMs } = e.data;
  try {
    const best = nest(
      input,
      timeMs,
      (r, tries) => postMessage({ type: 'best', result: r, tries }),
      undefined,
      Math.random,
      (done, total) => postMessage({ type: 'part', done, total }),
    );
    postMessage({ type: 'done', result: best });
  } catch (err) {
    postMessage({ type: 'error', message: String((err as Error)?.message ?? err) });
  }
};
