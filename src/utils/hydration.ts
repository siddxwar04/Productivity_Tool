interface PersistedStore {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
  };
}

/**
 * Resolves once saved data has loaded. Writing to a store before that would be
 * overwritten by the load. A store whose data can't be read never reports in, so
 * this gives up waiting after `timeoutMs`.
 */
export function whenHydrated(stores: PersistedStore[], timeoutMs = 4000): Promise<void> {
  const loads = stores.map(
    (store) =>
      new Promise<void>((resolve) => {
        if (store.persist.hasHydrated()) {
          resolve();
          return;
        }
        const stop = store.persist.onFinishHydration(() => {
          stop();
          resolve();
        });
      }),
  );
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });
  return Promise.race([Promise.all(loads).then(() => undefined), timeout]).finally(() =>
    clearTimeout(timer),
  );
}
