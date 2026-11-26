/**
 * Điểm vào và định tuyến cho Supabase Edge Function `station`.
 * Hỗ trợ CORS đầy đủ và nhận cả đường dẫn `/functions/v1/station/...` lẫn `/station/...`.
 */

import {
  createSupabaseRestClient,
  emptyResponse,
  handleClose,
  handleHeartbeat,
  handleOpen,
  handleResults,
  handleRoster,
  handleTempStudents,
  jsonResponse,
} from "./handlers.ts";

function parseSubPath(urlStr: string): string {
  const pathname = new URL(urlStr).pathname.replace(/\/+$/, "");
  const match = pathname.match(/(?:^|\/)(?:functions\/v1\/)?station(\/.*)?$/);
  if (match) {
    return match[1] || "/";
  }
  return pathname || "/";
}

function getRestClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }
  return createSupabaseRestClient(supabaseUrl, serviceRoleKey);
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return emptyResponse(204);
  }

  const db = getRestClient();
  if (!db) {
    return jsonResponse({ error: "server_misconfigured" }, 500);
  }

  const subPath = parseSubPath(req.url);

  try {
    if (subPath === "/open") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "method_not_allowed" }, 405);
      }
      return await handleOpen(req, db);
    }

    if (subPath === "/roster") {
      if (req.method !== "GET") {
        return jsonResponse({ error: "method_not_allowed" }, 405);
      }
      return await handleRoster(req, db);
    }

    if (subPath === "/heartbeat") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "method_not_allowed" }, 405);
      }
      return await handleHeartbeat(req, db);
    }

    if (subPath === "/temp-students") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "method_not_allowed" }, 405);
      }
      return await handleTempStudents(req, db);
    }

    if (subPath === "/results") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "method_not_allowed" }, 405);
      }
      return await handleResults(req, db);
    }

    if (subPath === "/close") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "method_not_allowed" }, 405);
      }
      return await handleClose(req, db);
    }

    return jsonResponse({ error: "not_found" }, 404);
  } catch {
    return jsonResponse({ error: "internal_error" }, 500);
  }
});
