-- Upload via link: admin bisa mempublikasikan link eksternal (MediaFire / sfl / Bicolink / Drive)
-- tanpa mengunggah file ke storage. Baris link memakai source_type = 'link' + external_url,
-- sedangkan storage_path-nya null.
alter table public.public_files add column source_type text not null default 'upload' check (source_type in ('upload', 'link'));
alter table public.public_files add column external_url text;
alter table public.public_files alter column storage_path drop not null;
alter table public.public_files drop constraint public_files_file_type_check;
alter table public.public_files add constraint public_files_file_type_check check (file_type = any (array['lua','luac','zip','link']));
-- 0002 mencabut select penuh lalu memberi grant per kolom; kolom baru butuh grant yang sama
-- supaya daftar file publik tetap bisa dibaca anon.
grant select (source_type, external_url) on public.public_files to anon, authenticated;
