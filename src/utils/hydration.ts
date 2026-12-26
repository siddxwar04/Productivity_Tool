export interface PersistedStore {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
    rehydrate: () => Promise<void> | void;
  };
}

/**
 * Resolves once saved data has loaded. If a load fails this keeps waiting, because
 * writing to a store that hasn't loaded would replace the saved data with defaults.
 */
export async function whenHydrated(stores: PersistedStore[]): Promise<void> {
  await Promise.all(
    stores.map(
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
    ),
  );
}
