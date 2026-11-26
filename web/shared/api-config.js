/**
 * Cấu hình kết nối Supabase và chọn chế độ dữ liệu (fixtures / live) dùng chung cho web giảng viên và app.
 * Chỉ chứa URL dự án và khoá publishable (tuyệt đối không lưu khoá service_role).
 */

const DEFAULT_SUPABASE_URL = "http://127.0.0.1:54321";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

function readStorageItem(key, storage = globalThis.localStorage) {
  try {
    if (!storage) {
      return null;
    }
    if (typeof storage.getItem === "function") {
      const value = storage.getItem(key);
      if (value !== null && value !== undefined) {
        return String(value);
      }
    }
    if (Object.prototype.hasOwnProperty.call(storage, key) && typeof storage[key] === "string") {
      return storage[key];
    }
  } catch {
    return null;
  }
  return null;
}

export function getSupabaseUrl(storage = globalThis.localStorage) {
  if (
    typeof globalThis.__AIDRIGHT_SUPABASE_URL__ === "string" &&
    globalThis.__AIDRIGHT_SUPABASE_URL__.trim()
  ) {
    return globalThis.__AIDRIGHT_SUPABASE_URL__.trim();
  }
  const stored = readStorageItem("aidright.supabaseUrl", storage);
  if (stored && stored.trim()) {
    return stored.trim();
  }
  return DEFAULT_SUPABASE_URL;
}

export function getSupabasePublishableKey(storage = globalThis.localStorage) {
  if (
    typeof globalThis.__AIDRIGHT_SUPABASE_PUBLISHABLE_KEY__ === "string" &&
    globalThis.__AIDRIGHT_SUPABASE_PUBLISHABLE_KEY__.trim()
  ) {
    return globalThis.__AIDRIGHT_SUPABASE_PUBLISHABLE_KEY__.trim();
  }
  const stored = readStorageItem("aidright.supabasePublishableKey", storage);
  if (stored && stored.trim()) {
    return stored.trim();
  }
  return DEFAULT_SUPABASE_PUBLISHABLE_KEY;
}

export const SUPABASE_URL = getSupabaseUrl();
export const SUPABASE_PUBLISHABLE_KEY = getSupabasePublishableKey();

function extractApiParamFromLocation(loc) {
  if (!loc || typeof loc !== "object") {
    return "";
  }
  try {
    if (typeof loc.search === "string" && loc.search) {
      const searchParams = new URLSearchParams(loc.search.replace(/^\?/, ""));
      const fromSearch = searchParams.get("api");
      if (fromSearch) {
        return fromSearch.trim().toLowerCase();
      }
    }
    if (typeof loc.hash === "string" && loc.hash.includes("?")) {
      const qIdx = loc.hash.indexOf("?");
      const hashParams = new URLSearchParams(loc.hash.slice(qIdx + 1));
      const fromHash = hashParams.get("api");
      if (fromHash) {
        return fromHash.trim().toLowerCase();
      }
    }
  } catch {
    return "";
  }
  return "";
}

/**
 * Xác định chế độ API hiện hành: "live" khi URL có api=live (trong search hoặc sau ? của hash)
 * hoặc localStorage["aidright.api"] === "live"; mặc định là "fixtures".
 */
export function getApiMode(loc = globalThis.location, storage = globalThis.localStorage) {
  const fromUrl = extractApiParamFromLocation(loc);
  if (fromUrl === "live") {
    return "live";
  }
  if (fromUrl === "fixtures") {
    return "fixtures";
  }
  const fromStorage = readStorageItem("aidright.api", storage);
  if (fromStorage && fromStorage.trim().toLowerCase() === "live") {
    return "live";
  }
  return "fixtures";
}
