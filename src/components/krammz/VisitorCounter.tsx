import { useCallback, useEffect, useState } from "react";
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

// Keyframes gerakan pas disentuh (self-contained di komponen ini
// supaya tidak perlu ubah index.css): pill membal, mata berkedip,
// angka melompat, cincin ripple mengembang. Hormati
// prefers-reduced-motion: semua animasi dimatikan kalau user
// mengaturnya di HP/browser.
const TAP_MOTION_CSS = `
@keyframes visitor-pill-pop {
  0% { transform: scale(1); }
  35% { transform: scale(1.12); }
  70% { transform: scale(0.94); }
  100% { transform: scale(1); }
}
@keyframes visitor-eye-wink {
  0% { transform: scale(1) rotate(0deg); }
  40% { transform: scale(1.35) rotate(-12deg); }
  100% { transform: scale(1) rotate(0deg); }
}
@keyframes visitor-count-jump {
  0% { transform: translateY(0) scale(1); }
  40% { transform: translateY(-3px) scale(1.25); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes visitor-ripple {
  0% { transform: scale(1); opacity: 0.7; }
  100% { transform: scale(1.9); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .visitor-pop, .visitor-eye, .visitor-count, .visitor-ripple { animation: none !important; }
}
`;

// Pill pengunjung di tengah header (kotak merah di screenshot):
// 👁 1.234 pengunjung
// Kalau tabel site_visits belum dibuat di Supabase, API balas
// ready:false dan pill ini sembunyi, supaya header tidak menampilkan
// angka bohong. Setelah SQL di docs/site-visits.sql dijalankan,
// pill muncul sendiri tanpa deploy ulang.
//
// Pill ini bisa disentuh: tiap sentuhan bikin pill membal (pop),
// mata berkedip, angka melompat, dan cincin ripple mengembang.
// Sentuhan TIDAK menambah hitungan pengunjung — hitungan cuma
// sekali per sesi browser (lihat lib/visits.ts), animasinya murni
// mainan biar header terasa hidup.
export function VisitorCounter() {
  const [total, setTotal] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  // Naik tiap sentuhan: key={...} me-remount elemen animasi supaya
  // keyframes jalan ulang di setiap tap, bukan cuma tap pertama.
  const [pops, setPops] = useState(0);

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

  const onTap = useCallback(() => setPops((p) => p + 1), []);
  const onKeyTap = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onTap();
      }
    },
    [onTap],
  );

  if (!ready || total === null) return null;
  const text = formatVisitors(total);
  if (text === null) return null;

  return (
    <>
      <style>{TAP_MOTION_CSS}</style>
      <button
        type="button"
        onPointerDown={onTap}
        onKeyDown={onKeyTap}
        className="visitor-pop relative inline-flex touch-manipulation cursor-pointer select-none items-center gap-1.5 rounded-full border border-primary/60 bg-background/80 px-3 py-1 text-xs font-semibold text-primary shadow-gold backdrop-blur transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-90"
        style={pops > 0 ? { animation: "visitor-pill-pop 0.45s ease" } : undefined}
        title="Jumlah pengunjung website ini"
        aria-label={`Jumlah pengunjung website ini: ${text}`}
      >
        {pops > 0 && (
          <span
            key={`ripple-${pops}`}
            aria-hidden
            className="visitor-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-primary/70"
            style={{ animation: "visitor-ripple 0.6s ease-out forwards" }}
          />
        )}
        <span
          key={`eye-${pops}`}
          aria-hidden
          className="visitor-eye inline-flex"
          style={pops > 0 ? { animation: "visitor-eye-wink 0.45s ease" } : undefined}
        >
          <Eye className="h-4 w-4" aria-hidden />
        </span>
        <span
          key={`count-${pops}`}
          className="visitor-count inline-block"
          style={pops > 0 ? { animation: "visitor-count-jump 0.45s ease" } : undefined}
        >
          {text}
        </span>
        <span className="font-normal text-muted-foreground">pengunjung</span>
      </button>
    </>
  );
}
