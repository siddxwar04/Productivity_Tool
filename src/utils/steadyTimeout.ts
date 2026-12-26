import { Platform } from 'react-native';

/**
 * Like setTimeout, but on web it runs in a worker. Browsers slow page timers in
 * background tabs to as little as once a minute, which would end a session late.
 */
const WORKER_SOURCE =
  'const t={};onmessage=e=>{const{id,ms}=e.data;if(ms<0){clearTimeout(t[id]);delete t[id]}' +
  'else t[id]=setTimeout(()=>{delete t[id];postMessage(id)},ms)}';

let worker: Worker | null | undefined;
let nextId = 1;
const waiting = new Map<number, () => void>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' })));
    worker.onmessage = (event: MessageEvent<number>) => {
      const run = waiting.get(event.data);
      waiting.delete(event.data);
      run?.();
    };
  } catch {
    worker = null; // Some browsers block workers. Fall back to the ordinary timer.
  }
  return worker;
}

/** Returns a function that cancels it. */
export function setSteadyTimeout(run: () => void, ms: number): () => void {
  const steady = Platform.OS === 'web' ? getWorker() : null;
  if (!steady) {
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  }
  const id = nextId++;
  waiting.set(id, run);
  steady.postMessage({ id, ms });
  return () => {
    if (waiting.delete(id)) steady.postMessage({ id, ms: -1 });
  };
}
