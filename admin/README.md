# KrammzLua — Admin Upload (website kedua)

Website admin TERPISAH dari situs publik. Satu-satunya tempat untuk upload
file, tempel link, hapus file, dan ganti password admin.

- Situs publik: https://krammzlua-filescript.vercel.app/ — murni baca, TANPA
  tombol login admin, tanpa panel admin, tanpa cek role.
- Website ini: halaman statis (HTML + JS saja, tanpa build) yang ngobrol
  langsung ke Supabase yang sama.

## Keamanan

- Halaman ini TIDAK ditautkan dari situs publik. Jangan bagikan link ini.
- `<meta name="robots" content="noindex, nofollow">` — mesin pencari diminta
  tidak mengindeks halaman ini.
- Login tetap butuh username + password admin (Supabase Auth), lalu dicek
  role `admin` di tabel `user_roles`.
- Semua tulis/hapus dijaga aturan database (RLS): hanya akun ber-role admin
  yang bisa insert/delete di `public_files` dan upload ke bucket `lua-files`.
- Key yang tertanam di `index.html` adalah **publishable key** (anon) — memang
  dirancang untuk dipakai di browser, sama seperti yang sudah terkirim di
  bundle JS situs publik. Bukan rahasia.

## Deploy

Project Vercel terpisah (static, tanpa build command): root repo ini,
framework preset "Other". Setiap push ke `main` deploy otomatis.

## Fitur

- Login admin (username → `<username>@krammzlua.app`)
- Upload file `.lua` / `.luac` / `.zip` (maks 8 MB) + foto/video preview
  (opsional, maks 20 MB)
- Tempel link (MediaFire / sfl / Bicolink / Drive / Mega / Dropbox / GitHub)
- Daftar file publik + hapus (file dan preview ikut terhapus dari server)
- Ganti password admin + logout
