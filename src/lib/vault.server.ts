import { isBotUserAgent } from "./security-rules";

export function clientIp(headers: Headers): string {
  return headers.get("cf-connecting-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Anonymous visitor fingerprint: hash of IP + user agent (raw IP is never stored). */
export async function visitorId(headers: Headers): Promise<string> {
  const data = new TextEncoder().encode(`${clientIp(headers)}|${headers.get("user-agent") ?? ""}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isBlocked(visitor: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("blocked_visitors").select("visitor").eq("visitor", visitor).maybeSingle();
  return !!data;
}

export async function blockVisitor(visitor: string, reason: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("blocked_visitors").upsert({ visitor, reason });
}

export function looksAutomated(headers: Headers): boolean {
  return isBotUserAgent(headers.get("user-agent"));
}
