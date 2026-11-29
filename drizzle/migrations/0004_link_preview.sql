-- Preview foto/video untuk entri file (upload maupun link). Preview disimpan di bucket
-- lua-files yang sama, di bawah prefix preview/. Admin boleh mengunggah satu foto atau
-- video (maks 20 MB) saat mempublikasikan file/link; publik melihatnya di kartu file.
-- BELUM diterapkan ke database live (limit Lovable habis) — terapkan file ini saat
-- akses database kembali, sebelum deploy Vercel.
alter table public.public_files add column preview_path text;
alter table public.public_files add column preview_type text;
alter table public.public_files add constraint public_files_preview_type_check check (preview_type in ('image', 'video'));
-- Konsistensi sumber entri (dipindah dari 0003 karena belum sempat diterapkan di sana):
-- link wajib punya external_url dan tidak punya storage_path; upload wajib punya storage_path.
alter table public.public_files add constraint public_files_link_source_check check (
  (source_type = 'link' and external_url is not null and storage_path is null)
  or (source_type = 'upload' and storage_path is not null)
);
-- 0002 mencabut select penuh lalu memberi grant per kolom; kolom baru butuh grant yang sama
-- supaya preview tetap bisa dibaca anon.
grant select (preview_path, preview_type) on public.public_files to anon, authenticated;
