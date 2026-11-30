# Rating bintang gabungan (semua pengunjung) — SQL siap pakai

Status sekarang: rating bintang di website tersimpan di HP masing-masing
(localStorage, lihat `src/lib/ratings.ts`). Siapa pun bisa ketuk bintang
1-5, tapi rata-rata gabungan antar pengunjung belum kelihatan karena
belum ada tabelnya.

## Cara mengaktifkan rating gabungan (1 menit)

1. Buka Supabase Dashboard → SQL Editor → New query.
2. Paste SEMUA isi file ini, lalu Run.
3. Kabari Muse — ganti isi `loadMyRatings`/`saveMyRating` di
   `src/lib/ratings.ts` dengan query ke tabel `file_ratings` di bawah,
   dan komponen `StarRating` langsung menampilkan rata-rata + jumlah
   pemberi rating tanpa diubah.

JANGAN taruh file ini di `supabase/migrations/` atau `drizzle/` — itu
ranah Lovable (lihat AGENTS.md). File ini cuma SQL mentah buat dijalankan
manual di dashboard.

```sql
create table public.file_ratings (
  id uuid primary key default gen_random_uuid(),
  file_id uuid references public.public_files(id) on delete cascade not null,
  voter_key text not null,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  unique (file_id, voter_key)
);

alter table public.file_ratings enable row level security;

-- Semua orang boleh lihat rating.
create policy "Anyone can view ratings"
  on public.file_ratings for select to anon, authenticated using (true);

-- Semua orang boleh kasih rating (voter_key = id acak di HP masing-masing,
-- disimpan di localStorage; satu HP = satu rating per file).
create policy "Anyone can rate"
  on public.file_ratings for insert to anon, authenticated
  with check (stars between 1 and 5);

-- Semua orang boleh ganti ratingnya sendiri.
create policy "Anyone can change a rating"
  on public.file_ratings for update to anon, authenticated using (true);

-- Rata-rata + jumlah rating per file (dipakai StarRating nanti):
-- select round(avg(stars), 1) as avg, count(*) as total
--   from public.file_ratings where file_id = '<id file>';
```
