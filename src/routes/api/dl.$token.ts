import { createFileRoute } from "@tanstack/react-router";
import { decryptBytes } from "@/lib/file-crypto";
import { looksAutomated, visitorId } from "@/lib/vault.server";

const BASE = { "X-Robots-Tag": "noindex, nofollow, noarchive", "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };
const deny = (status: number, msg: string) => new Response(msg, { status, headers: { ...BASE, "content-type": "text/plain; charset=utf-8" } });

export const Route = createFileRoute("/api/dl/$token")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!/^[0-9a-f-]{36}$/i.test(params.token)) return deny(404, "Not found");
        if (looksAutomated(request.headers)) return deny(403, "Forbidden");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const visitor = await visitorId(request.headers);
        // One use per token: claim it atomically.
        const { data: tok } = await supabaseAdmin
          .from("download_tokens")
          .update({ used_at: new Date().toISOString() })
          .eq("token", params.token).eq("visitor", visitor).is("used_at", null).gt("expires_at", new Date().toISOString())
          .select("file_id, inline")
          .maybeSingle();
        if (!tok) return deny(410, "Link kedaluwarsa atau sudah dipakai.");
        const { data: file } = await supabaseAdmin.from("public_files").select("name, file_type, storage_path, external_url").eq("id", tok.file_id).maybeSingle();
        if (!file) return deny(404, "Not found");
        if (!file.storage_path) {
          if (file.external_url) return Response.redirect(file.external_url, 302);
          return deny(404, "Not found");
        }
        const [{ data: blob }, { data: k }] = await Promise.all([
          supabaseAdmin.storage.from("lua-files").download(file.storage_path),
          supabaseAdmin.from("file_keys").select("key_b64").eq("file_id", tok.file_id).maybeSingle(),
        ]);
        if (!blob) return deny(404, "Not found");
        const raw = new Uint8Array(await blob.arrayBuffer());
        const body = k ? await decryptBytes(raw, k.key_b64) : raw; // legacy files uploaded before encryption
        const safeName = `${file.name}.${file.file_type}`.replace(/[^\w.\- ]/g, "_");
        return new Response(body, {
          headers: {
            ...BASE,
            "content-type": tok.inline ? "text/plain; charset=utf-8" : "application/octet-stream",
            "content-disposition": `${tok.inline ? "inline" : "attachment"}; filename="${safeName}"`,
          },
        });
      },
    },
  },
});
