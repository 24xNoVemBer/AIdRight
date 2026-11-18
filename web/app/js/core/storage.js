/**
 * Lớp lưu trữ bền vững trên thiết bị cho First AIde.
 * Ưu tiên IndexedDB, dự phòng localStorage, cuối cùng là bộ nhớ tạm trong phiên.
 * Mọi thao tác đều bọc try/catch để không bao giờ làm vỡ luồng ứng dụng.
 */

const DEFAULT_DB_NAME = "first-aide-db";
const DEFAULT_STORE_NAME = "app_kv";
const DEFAULT_PREFIX = "first_aide:";

function safeGetGlobal(prop) {
  try {
    return globalThis[prop] || null;
  } catch {
    return null;
  }
}

function openIdb(idbFactory, dbName, storeName) {
  return new Promise((resolve) => {
    try {
      if (!idbFactory || typeof idbFactory.open !== "function") {
        resolve(null);
        return;
      }
      const req = idbFactory.open(dbName, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (db && !db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName);
          }
        } catch {
          // Bỏ qua lỗi nâng cấp, chuyển sang dự phòng
        }
      };
      req.onsuccess = () => {
        resolve(req.result || null);
      };
      req.onerror = () => {
        resolve(null);
      };
      req.onblocked = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

function runIdbRequest(db, storeName, mode, executor) {
  return new Promise((resolve) => {
    try {
      if (!db) {
        resolve({ ok: false, value: undefined });
        return;
      }
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = executor(store);
      req.onsuccess = () => {
        resolve({ ok: true, value: req.result });
      };
      req.onerror = () => {
        resolve({ ok: false, value: undefined });
      };
    } catch {
      resolve({ ok: false, value: undefined });
    }
  });
}

function cloneSafe(value) {
  try {
    if (value === undefined) {
      return undefined;
    }
    return JSON.parse(JSON.stringify(value));
  } catch {
    return undefined;
  }
}

/**
 * Tạo đối tượng lưu trữ khoá–giá trị an toàn.
 * @param {{
 *   dbName?: string,
 *   storeName?: string,
 *   keyPrefix?: string,
 *   indexedDB?: IDBFactory | null,
 *   localStorage?: Storage | null
 * }} [options]
 */
export function createStorage(options = {}) {
  const dbName = options.dbName || DEFAULT_DB_NAME;
  const storeName = options.storeName || DEFAULT_STORE_NAME;
  const keyPrefix = options.keyPrefix || DEFAULT_PREFIX;
  const idbFactory =
    options.indexedDB !== undefined ? options.indexedDB : safeGetGlobal("indexedDB");
  const localStore =
    options.localStorage !== undefined ? options.localStorage : safeGetGlobal("localStorage");

  const memoryFallback = new Map();
  let dbPromise = null;

  function getDb() {
    if (!dbPromise) {
      dbPromise = openIdb(idbFactory, dbName, storeName);
    }
    return dbPromise;
  }

  function readLocal(key) {
    try {
      if (!localStore || typeof localStore.getItem !== "function") {
        return { found: false, value: undefined };
      }
      const raw = localStore.getItem(keyPrefix + key);
      if (raw === null || raw === undefined) {
        return { found: false, value: undefined };
      }
      return { found: true, value: JSON.parse(raw) };
    } catch {
      return { found: false, value: undefined };
    }
  }

  function writeLocal(key, value) {
    try {
      if (!localStore || typeof localStore.setItem !== "function") {
        return false;
      }
      localStore.setItem(keyPrefix + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function removeLocal(key) {
    try {
      if (!localStore || typeof localStore.removeItem !== "function") {
        return false;
      }
      localStore.removeItem(keyPrefix + key);
      return true;
    } catch {
      return false;
    }
  }

  function clearLocalPrefix() {
    try {
      if (!localStore) {
        return false;
      }
      if (typeof localStore.length === "number" && typeof localStore.key === "function") {
        const keysToDelete = [];
        for (let i = 0; i < localStore.length; i += 1) {
          const k = localStore.key(i);
          if (k && k.startsWith(keyPrefix)) {
            keysToDelete.push(k);
          }
        }
        for (const k of keysToDelete) {
          localStore.removeItem(k);
        }
        return true;
      }
      if (typeof localStore.clear === "function") {
        localStore.clear();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  return {
    async get(key, fallback = null) {
      try {
        const db = await getDb();
        if (db) {
          const res = await runIdbRequest(db, storeName, "readonly", (s) => s.get(key));
          if (res.ok && res.value !== undefined) {
            return cloneSafe(res.value) ?? fallback;
          }
        }

        const localRes = readLocal(key);
        if (localRes.found && localRes.value !== undefined) {
          return localRes.value;
        }

        if (memoryFallback.has(key)) {
          return cloneSafe(memoryFallback.get(key)) ?? fallback;
        }

        return fallback;
      } catch {
        return fallback;
      }
    },

    async set(key, value) {
      try {
        const clean = cloneSafe(value);
        if (clean === undefined) {
          return false;
        }
        memoryFallback.set(key, clean);
        const savedLocal = writeLocal(key, clean);

        const db = await getDb();
        if (db) {
          const res = await runIdbRequest(db, storeName, "readwrite", (s) => s.put(clean, key));
          if (res.ok) {
            return true;
          }
        }
        return savedLocal || true;
      } catch {
        return false;
      }
    },

    async remove(key) {
      try {
        memoryFallback.delete(key);
        removeLocal(key);
        const db = await getDb();
        if (db) {
          await runIdbRequest(db, storeName, "readwrite", (s) => s.delete(key));
        }
        return true;
      } catch {
        return false;
      }
    },

    async clear() {
      try {
        memoryFallback.clear();
        clearLocalPrefix();
        const db = await getDb();
        if (db) {
          await runIdbRequest(db, storeName, "readwrite", (s) => s.clear());
        }
        return true;
      } catch {
        return false;
      }
    },
  };
}

export const defaultStorage = createStorage();
export default defaultStorage;
