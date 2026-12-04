/**
 * Lớp lưu trữ bền vững trên thiết bị cho AIdRight.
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

// Recovery inspection must never create or upgrade a database.
function openIdbForExport(idbFactory, dbName) {
  return new Promise((resolve) => {
    try {
      const req = idbFactory.open(dbName);
      let settled = false, absent = false;
      const finish = (result) => {
        if (settled) { result.db?.close?.(); return; }
        settled = true;
        resolve(result);
      };
      req.onupgradeneeded = (event) => {
        // oldVersion zero means the requested database did not exist before this read.
        try { req.transaction.abort(); absent = event?.oldVersion === 0; } catch { finish({error:"storage_read_failed"}); }
      };
      req.onsuccess = () => finish(req.result ? {db:req.result} : {error:"storage_read_failed"});
      req.onerror = () => finish(absent ? {absent:true} : {error:"storage_read_failed"});
      req.onblocked = () => finish({error:"storage_read_failed"});
    } catch { resolve({error:"storage_read_failed"}); }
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

function writeIdbDurable(db, storeName, key, value) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.oncomplete = () => resolve(true);
      tx.onabort = tx.onerror = () => resolve(false);
      tx.objectStore(storeName).put(value, key);
    } catch {
      resolve(false);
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
      const attempt = openIdb(idbFactory, dbName, storeName);
      dbPromise = attempt;
      attempt.then((db) => { if (!db && dbPromise === attempt) dbPromise = null; });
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

  async function readDurableCopies(db, key) {
    const localRaw = localStore?.getItem?.(keyPrefix + key) ?? null;
    const localValue = localRaw === null ? undefined : JSON.parse(localRaw);
    if (!db) return { ok: Boolean(localStore?.getItem), value: localValue };

    const idb = await runIdbRequest(db, storeName, "readonly", (store) => store.get(key));
    if (!idb.ok) return { ok: false };
    if (idb.value !== undefined && localValue !== undefined &&
        JSON.stringify(idb.value) !== JSON.stringify(localValue)) {
      // Old versions could write localStorage while an older IndexedDB value remained.
      return { ok: false, error: "storage_copies_diverged" };
    }
    return {
      ok: true,
      value: idb.value === undefined ? localValue : cloneSafe(idb.value),
      hasIdbValue: idb.value !== undefined,
      localRaw,
    };
  }

  return {
    // Chỉ đọc hai bản legacy riêng rẽ; tuyệt đối không sửa hoặc chọn bản thắng.
    async getDurableCopiesForExport(key) {
      const copies = [];
      const issues = [];
      try {
        if (!localStore || typeof localStore.getItem !== "function") {
          issues.push({ source: "localStorage", error: "storage_read_failed" });
        } else {
          const raw = localStore.getItem(keyPrefix + key);
          if (raw !== null && raw !== undefined) {
            try { copies.push({ source: "localStorage", value: JSON.parse(raw) }); }
            catch { issues.push({ source: "localStorage", error: "invalid_queue" }); }
          }
        }
      } catch { issues.push({ source: "localStorage", error: "storage_read_failed" }); }
      try {
        const opened = idbFactory ? await openIdbForExport(idbFactory, dbName) : {absent:true};
        const db = opened.db;
        if (opened.error) issues.push({ source: "indexeddb", error: "storage_read_failed" });
        else if (db) {
          const idb = await runIdbRequest(db, storeName, "readonly", (store) => store.get(key));
          if (!idb.ok) issues.push({ source: "indexeddb", error: "storage_read_failed" });
          else if (idb.value !== undefined) copies.unshift({ source: "indexeddb", value: idb.value });
          db.close?.();
        }
      } catch { issues.push({ source: "indexeddb", error: "storage_read_failed" }); }
      return { ok: true, copies, issues };
    },

    // Hàng đợi cần phân biệt đọc lỗi với không có dữ liệu và chỉ xác nhận khi transaction commit.
    async getDurable(key) {
      try {
        const db = await getDb();
        if (idbFactory && !db) return { ok: false };
        const { ok, value, error } = await readDurableCopies(db, key);
        return ok ? { ok, value } : { ok, error };
      } catch { return { ok: false }; }
    },

    async setDurable(key, value) {
      try {
        const clean = cloneSafe(value);
        if (clean === undefined) return false;
        const db = await getDb();
        if (idbFactory && !db) return false;
        if (db) {
          const previous = await readDurableCopies(db, key);
          if (!previous.ok) return false;
          if (previous.localRaw !== null) {
            // Make the original durable in IndexedDB before removing its exact duplicate.
            if (!previous.hasIdbValue && !await writeIdbDurable(db, storeName, key, previous.value)) return false;
            if (localStore.getItem(keyPrefix + key) !== previous.localRaw || !removeLocal(key)) return false;
          }
          return await writeIdbDurable(db, storeName, key, clean);
        }
        return writeLocal(key, clean);
      } catch { return false; }
    },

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
        return savedLocal;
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
