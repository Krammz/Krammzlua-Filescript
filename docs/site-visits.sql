# Penghitung pengunjung website — SQL siap pakai

Status sekarang: tabel `site_visits` sudah dibuat (2026-12-01 lewat
Lovable `query_database`, karena akun Supabase user sendiri tidak
punya proyek ini — proyeknya milik Lovable Cloud). Yang masih harus
dijalankan dari file ini hanya policy INSERT di bawah (tabel + policy
SELECT sudah ada). Setelah policy INSERT jalan, header website
menampilkan jumlah pengunjung unik di tengah header (kotak merah di
screenshot), contoh: 👁 1.234 pengunjung.

Satu baris = satu pengunjung unik. Pengunjung yang sama
(IP + user agent yang sama, di-hash, IP asli tidak disimpan)
tidak dihitung dua kali walau buka website berkali-kali.

## Cara mengaktifkan policy INSERT (1 menit)

1. Buka Supabase Dashboard → SQL Editor → New query (atau jalankan
   lewat Lovable `query_database`).
2. Paste bagian `create policy "Anyone can record a visit"` di bawah,
   lalu Run.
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

-- Server menulis lewat /api/visits pakai ANON key (bukan service
-- role), karena env Vercel tidak punya SUPABASE_SERVICE_ROLE_KEY.
-- Karena itu anon perlu policy INSERT ini; tanpa ini pencatatan
-- kunjungan ditolak RLS dan angka tidak pernah naik.
create policy "Anyone can record a visit"
  on public.site_visits for insert to anon, authenticated
  with check (visitor_key is not null and length(visitor_key) <= 128);
```
