/** Web only: keeps added PDFs and images in the browser's own database, so they survive a reload. */

const DATABASE = 'nexara-files';
const STORE = 'files';
export const BROWSER_FILE = 'idb:';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Returns the address to save in place of a file path. */
export async function keepBrowserFile(id: string, file: Blob): Promise<string> {
  await run('readwrite', (store) => store.put(file, id));
  return `${BROWSER_FILE}${id}`;
}

/** A link the page can show. Release it with URL.revokeObjectURL when done. */
export async function openBrowserFile(address: string): Promise<string> {
  const file = await run<Blob | undefined>('readonly', (store) => store.get(address.slice(BROWSER_FILE.length)));
  if (!file) throw new Error('This file is no longer in this browser');
  return URL.createObjectURL(file);
}

export async function deleteBrowserFile(address: string): Promise<void> {
  await run('readwrite', (store) => store.delete(address.slice(BROWSER_FILE.length)));
}

export async function deleteAllBrowserFiles(): Promise<void> {
  await run('readwrite', (store) => store.clear());
}
