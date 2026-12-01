import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { looksAutomated, visitorId } from "@/lib/vault.server";

const BASE = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};

// Tabel site_visits belum ada di types.ts (file itu generated, dan
// tabelnya baru dibuat manual lewat docs/site-visits.sql), jadi pakai
// client tanpa tipe tabel di sini. Jangan pakai client ini di browser.
async function adminUntyped(): Promise<SupabaseClient> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}

async function totalVisits(): Promise<{ total: number; ready: boolean }> {
  try {
    const admin = await adminUntyped();
    const { count, error } = await admin
      .from("site_visits")
      .select("visitor_key", { count: "exact", head: true });
    if (error) return { total: 0, ready: false };
    return { total: count ?? 0, ready: true };
  } catch {
    return { total: 0, ready: false };
  }
}

export const Route = createFileRoute("/api/visits")({
  server: {
    handlers: {
      // Baca jumlah pengunjung, tanpa menambah hitungan.
      GET: async () => {
        const result = await totalVisits();
        return new Response(JSON.stringify(result), { headers: BASE });
      },
      // Hitung pengunjung ini sekali (unik per IP+UA, di-hash),
      // lalu kembalikan jumlah terbaru. Bot tidak dihitung.
      POST: async ({ request }) => {
        if (looksAutomated(request.headers)) {
          const result = await totalVisits();
          return new Response(JSON.stringify(result), { headers: BASE });
        }
        try {
          const admin = await adminUntyped();
          const visitor = await visitorId(request.headers);
          await admin
            .from("site_visits")
            .upsert({ visitor_key: visitor }, { onConflict: "visitor_key", ignoreDuplicates: true });
        } catch {
          // Gagal tulis (misal tabel belum dibuat) bukan alasan
          // merusak halaman: kembalikan jumlah yang ada saja.
        }
        const result = await totalVisits();
        return new Response(JSON.stringify(result), { headers: BASE });
      },
    },
  },
});
