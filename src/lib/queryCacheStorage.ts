import type { DehydratedState } from "@tanstack/react-query";

import { QUERY_CACHE_MAX_AGE } from "@/constants/workspace";

const DATABASE = "kasin-query-cache";
const STORE = "snapshots";

const openDatabase = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    let blocked = false;
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Query cache storage is blocked"));
    };
  });

async function accessCache<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = operation(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export const readQueryCache = async (key: string) => {
  await pendingWrite.catch(() => undefined);
  const cutoff = Date.now() - QUERY_CACHE_MAX_AGE;
  let result: DehydratedState | undefined;
  await accessCache("readwrite", (store) => {
    const request = store.openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      const state = cursor.value as DehydratedState | undefined;
      const queries = Array.isArray(state?.queries)
        ? state.queries.filter((query) => query?.state?.dataUpdatedAt >= cutoff)
        : [];
      if (!queries.length) {
        cursor.delete();
      } else {
        const snapshot = { mutations: [], queries };
        if (queries.length !== state?.queries.length) cursor.update(snapshot);
        if (cursor.key === key) result = snapshot;
      }
      cursor.continue();
    };
    return request;
  });
  return result;
};

let pendingWrite: Promise<unknown> = Promise.resolve();
let cacheGeneration = 0;

export const getQueryCacheGeneration = () => cacheGeneration;

export const writeQueryCache = (
  key: string,
  state: DehydratedState,
  generation: number,
) => {
  if (generation !== cacheGeneration) return Promise.resolve();
  pendingWrite = pendingWrite
    .catch(() => undefined)
    .then(() => {
      if (generation === cacheGeneration)
        return accessCache("readwrite", (store) => store.put(state, key));
    });
  return pendingWrite;
};

export const clearPersistedQueryCache = () => {
  cacheGeneration += 1;
  pendingWrite = pendingWrite
    .catch(() => undefined)
    .then(() => accessCache("readwrite", (store) => store.clear()));
  return pendingWrite.catch(() => undefined);
};
