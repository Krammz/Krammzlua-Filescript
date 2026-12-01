// Penghitung pengunjung: format angka + kunci sesi di browser.
//
// Angka totalnya disimpan di Supabase (tabel site_visits, lihat
// docs/site-visits.sql), satu baris per pengunjung unik. File ini
// cuma format tampilan dan kunci supaya satu sesi browser tidak
// kirim POST berkali-kali.

/** 1234 -> "1.234" (format Indonesia). */
export function formatVisitors(total: unknown): string | null {
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) return null;
  return total.toLocaleString("id-ID");
}

const SESSION_KEY = "krammzlua-visit-counted-v1";

export function alreadyCountedThisSession(): boolean {
  if (typeof window === "undefined" || !window.sessionStorage) return false;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function markCountedThisSession(): void {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Abaikan: gagal simpan sesi tidak boleh merusak halaman.
  }
}
