import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminEmailFor } from "./file-rules";
import { downloadCooldown, isLoginLocked, LOGIN_LOCK_MINUTES, TOKEN_TTL_SECONDS } from "./security-rules";
import { blockVisitor, clientIp, isBlocked, looksAutomated, visitorId } from "./vault.server";

export type TicketResult =
  | { ok: true; url: string }
  | { ok: false; reason: "blocked" | "cooldown" | "notfound"; retryAfter?: number };

export const requestDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ fileId: z.string().uuid(), inline: z.boolean(), human: z.literal(true) }).parse(d))
  .handler(async ({ data }): Promise<TicketResult> => {
    const headers = getRequest().headers;
    const visitor = await visitorId(headers);
    if (looksAutomated(headers)) {
      await blockVisitor(visitor, "bot user agent");
      return { ok: false, reason: "blocked" };
    }
    if (await isBlocked(visitor)) return { ok: false, reason: "blocked" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = Date.now();
    const hourAgo = new Date(now - 3600_000).toISOString();
    const minAgo = new Date(now - 60_000).toISOString();
    const [h, m] = await Promise.all([
      supabaseAdmin.from("download_events").select("id", { count: "exact", head: true }).eq("visitor", visitor).gte("created_at", hourAgo),
      supabaseAdmin.from("download_events").select("id", { count: "exact", head: true }).eq("visitor", visitor).gte("created_at", minAgo),
    ]);
    const wait = downloadCooldown(m.count ?? 0, h.count ?? 0);
    if (wait) return { ok: false, reason: "cooldown", retryAfter: wait };
    const { data: file } = await supabaseAdmin.from("public_files").select("id").eq("id", data.fileId).maybeSingle();
    if (!file) return { ok: false, reason: "notfound" };
    await supabaseAdmin.from("download_events").insert({ visitor });
    const { data: tok, error } = await supabaseAdmin
      .from("download_tokens")
      .insert({ file_id: file.id, visitor, inline: data.inline, expires_at: new Date(now + TOKEN_TTL_SECONDS * 1000).toISOString() })
      .select("token")
      .single();
    if (error) throw new Error("Could not create download token");
    return { ok: true, url: `/api/dl/${tok.token}` };
  });

export type LoginResult =
  | { ok: true; access_token: string; refresh_token: string }
  | { ok: false; reason: "locked" | "invalid"; minutes?: number };

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<LoginResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const username = data.username.trim().toLowerCase();
    const ip = clientIp(getRequest().headers);
    const since = new Date(Date.now() - LOGIN_LOCK_MINUTES * 60_000).toISOString();
    const { data: recent } = await supabaseAdmin
      .from("login_attempts").select("success").eq("username", username).gte("created_at", since)
      .order("created_at", { ascending: false }).limit(20);
    let fails = 0;
    for (const r of recent ?? []) { if (r.success) break; fails++; }
    if (isLoginLocked(fails)) return { ok: false, reason: "locked", minutes: LOGIN_LOCK_MINUTES };
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const anon = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error } = await anon.auth.signInWithPassword({ email: adminEmailFor(username), password: data.password });
    await supabaseAdmin.from("login_attempts").insert({ username, ip, success: !error });
    if (error || !auth.session) {
      console.warn(`[admin-login] failed login for "${username}" from ${ip}`);
      return isLoginLocked(fails + 1) ? { ok: false, reason: "locked", minutes: LOGIN_LOCK_MINUTES } : { ok: false, reason: "invalid" };
    }
    return { ok: true, access_token: auth.session.access_token, refresh_token: auth.session.refresh_token };
  });

export const deleteFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ fileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("public_files").select("storage_path").eq("id", data.fileId).maybeSingle();
    if (!row) return { ok: false };
    if (row.storage_path) await supabaseAdmin.storage.from("lua-files").remove([row.storage_path]);
    const { error } = await supabaseAdmin.from("public_files").delete().eq("id", data.fileId);
    return { ok: !error };
  });
