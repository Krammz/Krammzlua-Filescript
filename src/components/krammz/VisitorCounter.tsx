import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { alreadyCountedThisSession, formatVisitors, markCountedThisSession } from "@/lib/visits";

type VisitsResponse = { total: number; ready: boolean };

async function fetchVisits(count: boolean): Promise<VisitsResponse> {
  const res = await fetch("/api/visits", { method: count ? "POST" : "GET" });
  if (!res.ok) throw new Error("Gagal memuat pengunjung.");
  const data: unknown = await res.json();
  if (typeof data !== "object" || data === null) throw new Error("Respon pengunjung tidak valid.");
  const { total, ready } = data as VisitsResponse;
  if (typeof total !== "number" || typeof ready !== "boolean") {
    throw new Error("Respon pengunjung tidak valid.");
  }
  return { total, ready };
}

// Pill pengunjung di tengah header (kotak merah di screenshot):
// 👁 1.234 pengunjung
// Kalau tabel site_visits belum dibuat di Supabase, API balas
// ready:false dan pill ini sembunyi, supaya header tidak menampilkan
// angka bohong. Setelah SQL di docs/site-visits.sql dijalankan,
// pill muncul sendiri tanpa deploy ulang.
export function VisitorCounter() {
  const [total, setTotal] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const count = !alreadyCountedThisSession();
    fetchVisits(count)
      .then(({ total: t, ready: r }) => {
        if (!alive) return;
        if (count) markCountedThisSession();
        setTotal(t);
        setReady(r);
      })
      .catch(() => {
        if (!alive) return;
        setReady(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!ready || total === null) return null;
  const text = formatVisitors(total);
  if (text === null) return null;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-primary/60 bg-background/80 px-3 py-1 text-xs font-semibold text-primary shadow-gold backdrop-blur"
      title="Jumlah pengunjung website ini"
    >
      <Eye className="h-4 w-4" aria-hidden />
      <span>{text}</span>
      <span className="font-normal text-muted-foreground">pengunjung</span>
    </span>
  );
}
