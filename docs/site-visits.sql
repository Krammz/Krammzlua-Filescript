# Penghitung pengunjung website — SQL siap pakai

Status sekarang: website belum menghitung pengunjung sama sekali.
Setelah SQL ini dijalankan, header website menampilkan jumlah
pengunjung unik di tengah header (kotak merah di screenshot),
contoh: 👁 1.234 pengunjung.

Satu baris = satu pengunjung unik. Pengunjung yang sama
(IP + user agent yang sama, di-hash, IP asli tidak disimpan)
tidak dihitung dua kali walau buka website berkali-kali.

## Cara mengaktifkan (1 menit)

1. Buka Supabase Dashboard → SQL Editor → New query.
2. Paste SEMUA isi file ini, lalu Run.
3. Buka https://krammzlua-filescript.vercel.app/ — angkanya
   harus muncul di tengah header. Buka sekali lagi di tab
   lain / HP lain, angkanya naik 1.

JANGAN taruh file ini di `supabase/migrations/` atau `drizzle/` — itu
ranah Lovable (lihat AGENTS.md). File ini cuma SQL mentah buat
dijalankan manual di dashboard, sama seperti
`docs/file-ratings-shared.sql`.

```sql
create table public.site_visits (
  id uuid primary key default gen_random_uuid(),
  visitor_key text not null unique,
  created_at timestamptz not null default now()
);

alter table public.site_visits enable row level security;

-- Semua orang boleh lihat jumlah pengunjung.
create policy "Anyone can view site visits"
  on public.site_visits for select to anon, authenticated using (true);

-- Server (service role) yang menulis lewat /api/visits, jadi tidak
-- perlu policy insert untuk anon. Service role bypass RLS.
```
