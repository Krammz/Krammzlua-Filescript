// Rating bintang 1-5 per file, disimpan di HP pengunjung (localStorage).
//
// Kenapa localStorage dulu: rating gabungan antar semua pengunjung butuh
// tabel baru di database Supabase (file_ratings) + RLS-nya — itu ranah
// Lovable, bukan edit migration manual (lihat AGENTS.md). File SQL-nya
// sudah disiapkan di docs/file-ratings-shared.sql: begitu tabel itu
// di-apply, ganti isi loadMyRatings/saveMyRating di bawah ini dengan
// query Supabase dan rata-rata gabungan langsung jalan, komponen
// StarRating tidak perlu diubah.
const KEY = "krammzlua-my-ratings-v1";

/** 1-5 bulat, atau null kalau bukan rating valid. */
export function clampStars(n: unknown): number | null {
  if (typeof n !== "number" || !Number.isInteger(n)) return null;
  if (n < 1 || n > 5) return null;
  return n;
}

/** Rata-rata 1 desimal dari daftar bintang, null kalau kosong. */
export function averageOf(values: number[]): number | null {
  const valid = values.filter((v) => clampStars(v) !== null);
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10;
}

function readStore(): Record<string, number> {
  if (typeof window === "undefined" || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const s = clampStars(v);
      if (s !== null) out[k] = s;
    }
    return out;
  } catch {
    return {};
  }
}

export function getMyRating(fileId: string): number | null {
  return readStore()[fileId] ?? null;
}

/** Simpan rating 1-5 buat satu file. False kalau bintangnya tidak valid. */
export function saveMyRating(fileId: string, stars: number): boolean {
  const s = clampStars(stars);
  if (s === null) return false;
  if (typeof window === "undefined" || !window.localStorage) return false;
  try {
    const store = readStore();
    store[fileId] = s;
    window.localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
