# 04 — Rencana Pembangunan

Kerjakan **satu fase per sesi**. Setiap fase punya "Bukti selesai" yang harus benar-benar
dijalankan, bukan diasumsikan. Bila sebuah bukti gagal, perbaiki di fase itu juga.

Fase 1–8 dikerjakan di browser biasa (`npm run dev`). Electron baru masuk di Fase 9 —
membangun UI lewat jendela Electron hanya memperlambat tanpa manfaat.

| Fase | Isi |
| --- | --- |
| 0 | Pemeriksaan awal — **selesai** |
| 1 | Fondasi: dependensi, database, sistem desain — **selesai** |
| 2 | Pengaturan awal & login PIN — **selesai** |
| 3 | Kerangka aplikasi (sidebar, header, tema) — **selesai** |
| 4 | Catatan kas — inti aplikasi — **selesai** |
| 5 | Riwayat & log — **selesai** |
| 6 | Laporan — **selesai** |
| 7 | Cetak — **selesai** |
| 8 | Anggota, jenis, pengaturan, cadangan — **selesai** |
| 9 | Electron & pembuatan `.exe` — **selesai di macOS; uji di Windows belum** |
| 11 | Rincian Kas per Jenis & urutan cetak — **selesai** |
| 12 | Sisa Kas Tahun Sebelumnya & Tutup Buku — **selesai** |
| 10 | Pengujian, penyisiran UI, panduan pengguna — **selesai; gambar layar pemasangan Windows menyusul** |

Fase 11 dan 12 ditambahkan 9 Desember 2026 atas permintaan pemilik. Keduanya dikerjakan
sebelum Fase 10, karena Fase 10 menguji dan mendokumentasikan seluruh fitur.

---

## Fase 0 — Pemeriksaan awal

1. Periksa versi Next.js, React, dan Node di repo. Laporkan apa adanya — dokumen ini
   ditulis untuk App Router; bila yang ada Pages Router, hentikan dan tanyakan.
2. Pastikan TypeScript aktif dengan `strict: true`.
3. Baca `docs/01` dan `docs/02` seluruhnya.

**Bukti selesai:** ringkasan versi yang terbaca dan konfirmasi App Router + strict mode.

**Hasil (18 September 2026):** repo awal adalah `create-next-app` **JavaScript** (bukan
TypeScript) dengan Next 16.3.5 / React 19.2.8, App Router, Node 24 di mesin. Karena target
Windows 7 (`docs/05`), Next diturunkan ke 14.2.35 + React 18.3.1, seluruh berkas diubah ke
TypeScript `strict: true`, dan mesin pengembangan memakai Node 20.20.2 via nvm.

---

## Fase 1 — Fondasi

Buat:

```
src/server/db/{index.ts,schema.ts,migrate.ts,seed.ts}
src/lib/{rupiah.ts,tanggal.ts,validasi.ts,utils.ts}
src/app/globals.css          # token @theme Tailwind 4
drizzle.config.ts
```

Ketentuan:

- Skema lengkap sesuai `docs/02` §3.3, termasuk semua index.
- Pragma `journal_mode=WAL`, `foreign_keys=ON`, `busy_timeout=5000`.
- Migrasi dijalankan otomatis saat modul database pertama dimuat.
- `rupiah.ts` berisi `formatRupiah(n: number)` dan `terbilang(n: number)`.
  Tulis `terbilang` sendiri secara rekursif (satuan → belasan → puluhan → ratusan →
  ribu → juta → miliar → triliun); jangan menambah dependensi untuk ini.
- Token warna, radius, dan tipografi sesuai `docs/01` §3, ditulis sebagai `@theme`.

**Bukti selesai:**

```bash
npm run db:generate && npm run db:migrate
npm run db:studio   # tabel terlihat, jenis bawaan berjumlah 19
```

Serta unit test kecil untuk `terbilang`: `1250000` menghasilkan
*"satu juta dua ratus lima puluh ribu"*, dan `0` menghasilkan *"nol"*.

Ditambah, karena target Windows 7: **uji runtime Node 16** di `docs/05` §4 harus lolos
sebelum fase berikutnya — kalau fondasinya tidak jalan di Node 16, semua fase setelahnya
sia-sia.

**Hasil (18 September 2026):** semua bukti dijalankan dan lolos —
`db:generate` → `drizzle/0000_skema_awal.sql` (5 tabel, semua index); `db:migrate` dua kali
→ 19 jenis, seed idempoten (0 ditambahkan pada pemanggilan kedua), `journal_mode = wal`;
`npm test` → 12 tes lulus (`rupiah.test.ts`, `tanggal.test.ts`); `typecheck` dan `lint`
bersih; `next build` standalone; server standalone berjalan di Electron 22.3.27 sebagai
Node 16.17.1 dengan polyfill (`electron/polyfill-node16.js`) — halaman berbasis SQLite 200,
Server Action berjalan, tampilan di Chromium 108 benar. Halaman `/` saat ini adalah halaman
uji sementara (`src/app/page.tsx` + `src/server/actions/uji-fondasi.ts`) yang **digantikan
layar kunci di Fase 2** — hapus keduanya saat itu.

---

## Fase 2 — Pengaturan awal & PIN

Buat:

```
src/middleware.ts
src/app/setup/page.tsx  + komponen langkahnya
src/app/(auth)/page.tsx + komponen papan angka
src/server/auth/{session.ts,pin.ts}
src/server/actions/setup.ts
```

Ketentuan sesuai `docs/02` §4. Yang mudah terlewat:

- `middleware.ts` di Next 14 berjalan di edge dan **tidak bisa membuka SQLite**, dan
  pengalihan dari middleware mengubah `127.0.0.1` jadi `localhost` (cookie hilang di
  Electron) — ia hanya memperpanjang cookie; pengalihan dan pemeriksaan "sudah setup?"
  ada di layout/halaman (`docs/02` §4.1).
- Next 14 memakai `useFormState` dari `react-dom` (bukan `useActionState`), dan `cookies()`
  sinkron.
- `/setup` hanya bisa dibuka saat baris pengaturan belum ada — sesudahnya dialihkan.
- Penolakan PIN mudah ditebak (angka sama / berurutan).
- Kode pemulihan memakai alfabet tanpa karakter rancu, ditampilkan sekali,
  dengan centang konfirmasi sebelum lanjut.
- Jeda setelah percobaan gagal disimpan di database, bukan di memori.
- Papan angka di layar wajib ada; PIN terverifikasi otomatis di digit keenam.

**Bukti selesai:** hapus berkas database, jalankan aplikasi, lewati pengaturan awal,
kunci, buka lagi dengan PIN, salah PIN lima kali dan pastikan terkunci sementara,
lalu uji jalur Lupa PIN dengan kode pemulihan.

**Hasil (18 September 2026):** dijalankan dengan skrip pengemudi Electron 22 (Chromium 108)
terhadap server standalone di runtime Node 16 dengan database kosong — 24 langkah lolos:
`/` → `/setup`; wizard 3 langkah; kode pemulihan tampil dan tombol Lanjut nonaktif sebelum
dicentang; `/beranda` menyapa nama bendahara; `/setup` setelah setup dialihkan; Kunci →
layar PIN; salah PIN 5× → *"Terlalu banyak percobaan. Coba lagi dalam 1 menit."*, papan
angka nonaktif, PIN benar pun ditolak selama jeda (jeda tersimpan di DB); setelah 60 detik
hitung mundur habis dan PIN benar membuka; Lupa PIN dengan kode salah ditolak, kode benar
→ PIN baru + kode baru; PIN lama ditolak, PIN baru membuka. `npm test` 16 lulus
(ditambah `pin.test.ts`). Berkas tambahan di luar daftar: `server/actions/auth.ts`
(bukaKunci, kunci, pulihkanPin), `server/auth/{secret,token}.ts`, `server/config.ts`,
`lib/hasil.ts`, `components/ui/{button,input,label,checkbox,pesan-galat}.tsx`,
`components/auth/{InputPin,KotakPin,PapanAngka,KodePemulihan}.tsx`,
`electron/sesi-secret.js`, kerangka sementara `(app)/layout.tsx` + `beranda/page.tsx`.

Dua jebakan yang ditemukan dan ditulis di `docs/02` §4.1–4.2: pengalihan dari middleware
mengubah `127.0.0.1` menjadi `localhost` (cookie hilang di Electron), dan Server Action
yang memasang cookie me-refresh halaman sehingga layar kode pemulihan terlewati.

shadcn/ui: CLI versi terbaru (v4) memasang paket runtime `shadcn`, `cn`, `tw-animate-css`,
font Geist, dan palet oklch — bertentangan dengan token hex untuk Chromium 108. Komponen
UI ditulis sendiri bergaya shadcn di `components/ui/` di atas `radix-ui` +
`class-variance-authority` (keduanya dependensi shadcn sendiri).

---

## Fase 3 — Kerangka aplikasi

Buat `src/app/(app)/layout.tsx` beserta sidebar, header, penyedia tema, dan `sonner`
untuk toast. Beranda diisi kerangka kosong dulu.

Ketentuan: sidebar menciut di bawah 1100px, menjadi bilah bawah di bawah 768px, tombol
Kunci di header, mode gelap mengikuti sistem.

**Bukti selesai:** buka di lebar 360px, 800px, dan 1440px — navigasi berfungsi di ketiganya
tanpa geser samping. Mode gelap tidak menghasilkan teks berkontras rendah.

**Hasil (18 September 2026):** skrip Electron 22 menavigasi keenam rute di 1440/800/360px
lewat tautan yang benar-benar terlihat (sidebar penuh / sidebar ikon / bilah bawah + ikon
header) — 18/18 tanpa geser samping dan tepat satu item aktif; label bilah bawah tidak
terpotong di 360px; pilihan Gelap di Pengaturan menerapkan `data-tema`, menampilkan toast
*"Tampilan diubah."*, dan bertahan setelah muat ulang; "Ikuti komputer" mengikuti perubahan
tema sistem. Kontras seluruh pasangan token dihitung (WCAG): semua ≥ 4.5:1 setelah tiga
token disesuaikan (`primary-fg` dan `arah-fg` gelap di mode gelap, `primary-soft`).

Dua temuan: (1) `tailwind-merge` membuang `text-primary-fg`/`text-arah-fg` karena mengira
bentrok dengan ukuran font kustom (`text-form`) — `cn()` kini didaftari token kita, ada
tesnya di `lib/utils.test.ts`; (2) di bilah bawah hanya lima item yang muat di 360px,
Pengaturan pindah ke ikon header (`docs/01` §4). Berkas: `components/kerangka/*`,
`components/ui/{keadaan-kosong,judul-halaman}.tsx`, `actions/pengaturan.ts` (baru
`aturTema`), halaman kerangka keenam rute, skrip tema inline di `app/layout.tsx`.

---

## Fase 4 — Catatan kas

Inti aplikasi. Selesaikan sampai benar-benar nyaman dipakai sebelum lanjut.

```
src/app/(app)/catatan/{page.tsx,baru/page.tsx,[id]/ubah/page.tsx}
src/server/actions/transaksi.ts
src/server/queries/transaksi.ts
src/server/services/{nomor-bukti.ts,penguncian.ts,log.ts}
src/app/api/bukti/[nama]/route.ts
src/components/keuangan/{FormCatatan,KartuCatatan,BarisFilter,InputRupiah,DialogHapus}.tsx
```

Ketentuan sesuai `docs/02` §5 dan `docs/01` §5.4–5.5. Yang mudah terlewat:

- Kecocokan `jenisId` ↔ `arah` diperiksa di server.
- Nomor bukti dihitung dalam transaksi SQLite dan memperhitungkan catatan terhapus.
- Dialog kemungkinan duplikat, bukan penolakan.
- Hapus bersifat lunak; **semua** query pembacaan memfilter `dihapusPada IS NULL` —
  pakai satu helper query dasar bersama.
- Terbilang muncul saat mengetik jumlah.
- Dialog hapus menyebutkan isi catatan.
- Foto bukti dikompresi di klien, disimpan di folder data, disajikan lewat route handler
  dengan pemeriksaan nama berkas.

**Bukti selesai:** catat lima transaksi lewat UI (campuran masuk dan keluar, satu dengan
foto), ubah salah satu, hapus satu, dan pastikan nomor bukti berurutan serta tidak ada
yang terpakai ulang setelah penghapusan.

**Hasil (18 September 2026):** skrip Electron 22 (Chromium 108 ↔ server Node 16) mengisi
form sungguhan: 5 catatan → `KM-0001, KK-0001 (foto, transfer), KM-0002, KK-0002, KM-0003`;
catatan ke-5 (tanggal+jenis+jumlah sama dengan #1) memunculkan dialog *"Catatan serupa
sudah ada"* dan tersimpan setelah *Tetap Simpan*; terbilang tampil saat mengetik; ubah
KM-0002 (jenis nonaktif di mode ubah); hapus KK-0002 lewat dialog yang menyebutkan isinya;
catatan keluar berikutnya mendapat **KK-0003** (KK-0002 tidak dipakai ulang); foto bukti
terkompresi di klien (2400×1800 PNG → 1600×1200 JPG 18 KB) dan terbuka lewat
`/api/bukti/`; penyaring Uang Keluar dan ringkasan SQL benar; validasi form kosong
memberi 4 kalimat; 360px tanpa geser samping. Log: 5 buat, 1 ubah, 1 hapus, 1 buat.
`npm test` 21 lulus (ditambah `nomor-bukti.test.ts` dengan SQLite in-memory: urut per
arah/tahun, nomor terhapus tidak dipakai ulang, lanjut benar setelah 9999).

Temuan: (1) Node 16 tidak punya `Blob`/`File` global — ditambahkan ke polyfill
(`docs/05` §4); (2) `max()` teks salah setelah nomor 9999 → urutan diambil sebagai angka
lewat `cast(substr(...))`; (3) konstanta yang diekspor dari berkas `'use client'` tidak
bisa dipakai Server Component — pilihan rentang pindah ke `lib/tanggal.ts`; (4) ubah arah
(masuk ↔ keluar) ditolak di mode ubah karena nomor bukti sudah terbit — hapus lalu buat
baru (`services/transaksi.ts`). Berkas tambahan: `server/galat.ts` (GalatPengguna),
`services/{transaksi,bukti,laporan}.ts` (laporan baru `hitungSisaKas`),
`components/ui/{dialog,dropdown-menu,select,pilihan-ganda}.tsx`,
`components/keuangan/{InputBukti,DaftarCatatan,BannerKasMinus}.tsx`, `(app)/not-found.tsx`.
Daftar memakai halaman 50 catatan; ringkasan tetap dari seluruh hasil penyaringan.

---

## Fase 5 — Riwayat & log

```
src/app/(app)/riwayat/page.tsx
src/server/queries/riwayat.ts
```

Ketentuan: log ditulis dari service penyimpanan (sudah dibuat di Fase 4), perbandingan
Sebelum→Sesudah dihitung di server dan hanya menampilkan field yang berubah, tombol
Kembalikan untuk entri terhapus, dan kartu Pemeriksaan Kas di bagian atas.

**Bukti selesai:** ubah satu catatan lalu pastikan hanya field yang benar-benar berubah
yang muncul. Hapus dan kembalikan satu catatan, lalu pastikan Pemeriksaan Kas kembali
berstatus Cocok.

**Hasil (18 September 2026):** di Electron 22 / Node 16 dengan data Fase 4 — linimasa
per hari terbaru dulu (Dibuat, Dihapus, Diubah, …); entri Diubah KM-2026-0002 hanya
menampilkan satu baris *Jumlah Rp 500.000 → Rp 750.000*; tombol Kembalikan pada entri
Dihapus KK-2026-0002 → toast, entri baru *Dikembalikan*, tombol hilang, KK-2026-0002
tampil lagi di Catatan Kas; Pemeriksaan Kas **Cocok** (Rp 855.000 = Rp 855.000). Uji
ketahanan: angka KM-2026-0001 diubah langsung lewat sqlite3 tanpa aplikasi → **Tidak
Cocok**; dipulihkan → Cocok lagi.

Pemeriksaan Kas dibuat sebagai pemeriksaan sungguhan: rumus dari tabel `transaksi`
(saldo awal + Σ masuk − Σ keluar) dibandingkan dengan **pemutaran ulang seluruh log**
(buat +, hapus −, kembalikan +, ubah selisih) — dua jalur hitung yang terpisah, sehingga
"Tidak Cocok" berarti ada baris yang berubah di luar aplikasi atau log yang hilang.
Berkas: `queries/riwayat.ts`, `services/laporan.ts` (`periksaKas`),
`components/riwayat/{KartuPemeriksaan,EntriRiwayat}.tsx`, halaman riwayat berhalaman 50.

---

## Fase 6 — Laporan

```
src/app/(app)/laporan/page.tsx + komponen
src/server/services/laporan.ts
src/server/queries/laporan.ts
src/app/(app)/beranda/page.tsx    # isi sungguhan, memakai service yang sama
```

`services/laporan.ts` adalah satu-satunya tempat rumus keuangan hidup. Beranda memanggil
service yang sama, bukan query sendiri.

Ketentuan sesuai `docs/02` §6. Yang mudah terlewat:

- Minggu dimulai Senin.
- Sisa Kas Awal dan Akhir mengabaikan penyaring jenis/metode.
- Persentase dijaga dari pembagian nol.
- Agregasi memakai `sum()`/`count()` SQL, bukan menjumlahkan di JavaScript.

**Bukti selesai:** buat transaksi tepat di tanggal 1 dan tanggal terakhir sebuah bulan,
lalu pastikan keduanya terhitung di rentang Bulanan. Uji minggu yang melintasi pergantian
tahun. Pastikan angka di Beranda sama persis dengan Laporan rentang Tahunan.

**Hasil (18 September 2026):** rumus hidup di `services/laporan-rumus.ts` (murni, menerima
Db) dengan 6 tes SQLite in-memory: batas bulan (1 dan 28 Feb ikut, 31 Jan dan 1 Mar tidak),
minggu 29 Des 2025 – 4 Jan 2026, penyaring jenis tidak mengubah Sisa Kas Awal/Akhir,
catatan terhapus tidak ikut, persen per jenis (0 bila total 0), grafik 12 bulan.
`services/laporan.ts` mengikatnya ke database (`susunLaporan`, `dataBeranda`). Lewat UI di
Electron 22 / Node 16: catatan 1 Agu + 31 Agu (+ 31 Jul sebagai pembanding) → Bulanan
Agustus masuk 100.000, keluar 40.000, 2 catatan, Sisa Kas Awal 1.593.000 (= 500.000 saldo
awal + semua sebelum 1 Agu); Mingguan acuan 1 Jan 2026 → *29 Desember 2025 sampai
4 Januari 2026*, 111.000/22.000, catatan 5 Jan tidak ikut; Harian 31 Agu benar; penyaring
jenis Iuran: masuk berubah, Sisa Kas Akhir tetap 1.653.000; **Beranda Sisa Kas =
Laporan Tahunan Sisa Kas Akhir (Rp 2.508.000)** dan Uang Masuk/Keluar Bulan Ini = Laporan
Bulanan. Grafik Recharts: sumbu Y rupiah penuh, legenda urutan tetap dengan teks token,
tabel alternatif; palet batang divalidasi untuk buta warna (mode gelap memakai
`--color-grafik-*` yang lebih gelap). 360px tanpa geser samping.

Catatan: tombol **Cetak** di Laporan menyusul di Fase 7 bersama rutenya — supaya tidak ada
tautan buntu. Gradien kartu sisa kas ditulis sebagai utilitas sendiri (`gradien-primary`)
karena `bg-linear-*` Tailwind 4 memakai sintaks `in oklab` yang tidak dikenal Chromium 108.

---

## Fase 7 — Cetak

```
src/app/cetak/[dokumen]/page.tsx
src/app/cetak/cetak.css
src/components/keuangan/cetak/{Kop,TandaTangan}.tsx
```

Ketentuan sesuai `docs/02` §7. Uji dengan sekitar 300 baris untuk memastikan judul kolom
berulang di setiap halaman dan tidak ada baris yang terpotong di tengah.

**Bukti selesai:** ketiga dokumen tercetak rapi lewat pratinjau cetak browser di kertas A4,
dan angkanya sama dengan tampilan layar untuk rentang yang sama. Nama bendahara kosong
menghasilkan garis tanda tangan kosong, bukan tulisan "null".

**Hasil (18 September 2026):** 300 baris uji disisipkan (total 308 dalam rentang 1 Agu –
18 Sep 2026); ketiga dokumen dirender di Electron 22 dan diekspor `printToPDF` A4:
`ringkas` 2 halaman (Sisa Kas Akhir Rp 36.983.000 dan 308 catatan = layar Laporan),
`buku-kas` lanskap 18 halaman dengan judul kolom berulang dan baris utuh (diperiksa
visual halaman 2), `pemeriksaan` 2 halaman dengan 15 perubahan dalam rentang. Tidak ada
"null"/"undefined" di dokumen mana pun; nama ketua kosong → garis kosong. Berita Acara
menunjukkan TIDAK COCOK — benar, karena 300 baris uji masuk tanpa log (database uji
dikembalikan sesudahnya). Tombol Cetak di Laporan membuka pilihan tiga dokumen dengan
rentang/penyaring yang sedang tampil.

Keputusan: Buku Kas mengabaikan penyaring jenis/cara bayar (saldo berjalan hanya bermakna
untuk seluruh catatan). Nomor halaman: Chromium tidak mendukung `@page` margin box, jadi
nomor halaman datang dari header/footer bawaan dialog cetak (opsi *Headers and footers*)
dan, di Electron, dari `footerTemplate` pada `printToPDF` (Fase 9). `?cetak=0` mematikan
pemanggilan `window.print()` otomatis (dipakai pengujian).

---

## Fase 8 — Anggota, jenis, pengaturan, cadangan

```
src/app/(app)/anggota/page.tsx
src/app/(app)/pengaturan/page.tsx
src/server/actions/{anggota.ts,jenis.ts,pengaturan.ts,cadangan.ts}
src/server/services/cadangan.ts
src/app/api/cadangan/route.ts
```

Ketentuan:

- Jenis bawaan tidak bisa dihapus — ditegakkan di server, bukan hanya tombol dinonaktifkan.
- Jenis yang sudah dipakai catatan tidak bisa dihapus; tangkap galat kunci asing dan ubah
  jadi pesan Indonesia yang menyarankan menonaktifkannya saja.
- Ganti PIN meminta PIN lama.
- Cadangan otomatis dengan `VACUUM INTO` saat aplikasi dibuka, sisakan 10 berkas.
- Pulihkan menampilkan ringkasan isi berkas sebelum konfirmasi.

**Bukti selesai:** buat cadangan, tambah beberapa catatan, pulihkan cadangan tadi, dan
pastikan data kembali ke keadaan semula beserta cadangan otomatis "sebelum-pulihkan".

**Hasil (18 September 2026):** 26 langkah di Electron 22 / Node 16 (mode browser, tanpa
`window.stm`): cadangan otomatis `stm-YYYYMMDD-HHmm.db` tercipta saat aplikasi dibuka;
anggota ditambah lewat panel geser, validasi nama pendek, catatan atas nama anggota
menaikkan *Total iuran* di kartunya; jenis baru "Arisan Bulanan" ditambah, tombol Hapus
hanya ada untuk jenis buatan sendiri, hapus jenis yang sudah dipakai ditolak dengan
kalimat yang menyarankan nonaktifkan (galat kunci asing ditangkap), nonaktifkan berhasil;
ganti PIN dengan PIN lama salah ditolak, PIN mudah ditebak ditolak, PIN benar diganti dan
membuka kunci; tutup pembukuan sampai 31 Agustus → catatan 15 Agustus ditolak dengan pesan
docs/02 §5.5, buka penguncian; **Buat Cadangan Sekarang** membuat `manual-*.db` + unduhan
`/api/cadangan`; tambah 2 catatan (8 → 10); Pulihkan dari daftar menampilkan ringkasan
(nama STM, jumlah catatan, rentang, sisa kas) → 8 catatan lagi, `sebelum-pulihkan-*.db`
tercipta, Pemeriksaan Kas Cocok; saldo awal 1.500.000 langsung mengubah sisa kas Beranda.

Keputusan: koneksi database dipegang lewat Proxy (`db/index.ts`) sehingga pulihkan cukup
menutup dan membuka ulang koneksi tanpa mulai ulang proses — berlaku di browser maupun
Electron. Di Electron, alur cadangan: `window.stm.pilihLokasiCadangan()` → path →
`cadangkanKeLokasi(path)` (VACUUM INTO tetap di server); pulihkan:
`pilihBerkasPulihkan()` → `periksaBerkasPulihkan(path)` → dialog → `pulihkanDari(path)`.
Di browser: unduhan `/api/cadangan` dan unggah berkas lewat Server Action. Kartu **Tutup
Pembukuan** ditambahkan di Pengaturan (dibutuhkan docs/02 §5.5, belum tercantum di
tabel docs/01 §5.9). Jenis: kode buatan pengguna melanjutkan PMxx/PKxx; arah jenis tidak
bisa diubah setelah dibuat.

---

## Sisipan — pilihan bisa dicari, kalender, logo (18 September 2026)

Atas permintaan: semua `<select>` diganti `PilihanCari` (cmdk) termasuk kolom "Dari /
Untuk siapa" yang kini menerima anggota terdaftar **atau** nama bebas dari kotak yang sama;
semua `<input type="date">` diganti `PilihTanggal` (react-day-picker, Senin pertama,
dropdown bulan/tahun, tanggal masa depan nonaktif); logo `src/assets/logo-app.png`
dipasang di layar kunci, pengaturan awal, sidebar, header sempit; favicon dan
`build/icon.ico` dibuat oleh `scripts/buat-ikon.mjs`. Diuji di Electron 22 / Node 16:
cari "santun" → satu hasil, nama bebas "Ibu Marni" tersimpan sebagai `nama_pihak`,
kalender memilih 2 September dan mengunci tanggal setelah hari ini, penyaring Catatan Kas
dan Laporan bekerja lewat combobox/kalender, 360px tanpa geser samping.

## Sisipan — Spesifikasi Pembaruan 2 (`docs/STM_KEUANGAN_SPEC_2.md`), 18 September 2026

Spec 2 ditulis untuk repo Laravel `stm-management-lite`; diterjemahkan ke arsitektur ini
dengan aturan bisnis yang sama. Pemetaan:

| Spec 2 | Di repo ini |
| --- | --- |
| `keuangan_anggota_keluarga` | tabel `anggota_keluarga` (migrasi `0001_keluarga_nominal_periode.sql`) |
| kolom `status`, `tanggal_meninggal`, `ditandai_oleh_transaksi_id` | kolom sama di `anggota` dan `anggota_keluarga`; `anggota_asal_id`, `tanggal_bergabung`, `pindah_ke_anggota_id` (Bagian C) |
| `keuangan_tipe.menandai_meninggal`, `nominal_bawaan`, `nominal_dikunci`, `periode` | kolom sama di `jenis`; nominal INTEGER rupiah penuh |
| `PenandaMeninggalService` + `TransaksiObserver` | `services/penanda-meninggal.ts` (murni, menerima Db) dipanggil dari `services/transaksi.ts` pada buat/ubah/hapus/kembalikan — bukan dari Server Action |
| `TransaksiRequest::after()` | `services/aturan-catatan.ts`: `periksaKeluargaMilik`, `periksaNominal`, `cariDuplikat` per periode |
| Route keluarga | halaman `/anggota/[id]/keluarga` + aksi `tambahKeluarga/ubahKeluarga/hapusKeluarga/pecahKeluarga` |
| `?jenis=masuk&tipe=PM11&anggota=` | dibaca `catatan/baru/page.tsx` sebagai nilai awal form |
| Permission | tidak ada (aplikasi satu pengguna) |
| Test §A8, §B7 | `services/penanda-meninggal.test.ts` (9 tes: penanda, batal, manual tak tersentuh, pindah sasaran, ganti jenis, kepemilikan, kunci nominal, duplikat per periode, seed 21) |

Tambahan atas permintaan: **nomor anggota** (`anggota.nomor`, unik, disarankan `A-0001`
berurutan tapi bisa diubah) dan **alamat dengan pin peta** (Leaflet + ubin OpenStreetMap,
pusat bawaan 3.5916998, 98.7858193; `anggota.lat/lng` REAL). Peta adalah **pengecualian
aturan tanpa internet**: ubin butuh koneksi; tanpa koneksi peta kosong tapi pin dan
koordinat tetap tersimpan. Marker memakai SVG inline supaya tidak bergantung berkas Leaflet.

**Hasil uji (Electron 22 / Node 16, 30 langkah):** PM01 nominal 50.000 + kunci → form
mengisi 50.000, `readOnly`, petunjuk; iuran kedua bulan sama → dialog *"Sepertinya Budi
Santoso sudah membayar Iuran Wajib Anggota untuk September 2026 (nomor bukti KM-2026-0006).
Tetap simpan?"*; sakelar penanda hanya tampil untuk uang keluar; label opsi *Iuran Wajib
Anggota · Rp 50.000 / bulan*; nomor anggota disarankan A-0001; klik peta → koordinat
tersimpan; tiga tanggungan (satu meninggal manual); santunan untuk Ani → kotak *"Siapa yang
meninggal?"*, kalimat penegas, kartu catatan *Meninggal: Ani Santoso · Istri*, DB Ani
meninggal dengan penanda; santunan kedua → peringatan santunan ganda; hapus → Ani aktif
lagi, Nenek (manual) tetap meninggal; santunan tanpa tanggungan menandai Budi sendiri;
pecah Cahyo → anggota baru "Pecah KK, bergabung 18 September 2026", induk menampilkan
*Sudah jadi anggota sendiri*, diarahkan ke `/catatan/baru?jenis=masuk&tipe=PM11&anggota=3`
dengan jenis dan nama terisi; tombol pecah tidak tampil untuk yang meninggal; 360px tanpa
geser samping.

Jebakan E1 (tanggal sebagai UTC) tidak berlaku: semua tanggal `TEXT 'YYYY-MM-DD'`. E2 (soft
delete melewati FK) sudah ditangani sejak Fase 8: pemakaian diperiksa eksplisit.

## Sisipan — Iuran Duka, menu Jenis Uang, daftar anggota besar, peta anggota (18 September 2026)

- Jenis bawaan `PM12` Iuran Duka (seed idempoten menambahkannya ke pemasangan lama saat
  start; 22 jenis).
- Menu **Jenis Uang** (`/jenis`) terpisah dari Pengaturan; Pengaturan menyisakan tautan.
- Keterangan catatan terisi otomatis dari jenis dan boleh diubah (`FormCatatan`).
- Daftar anggota: 25 per halaman, pencarian & penyaring di server (`daftarAnggota(filter,
  halaman)`, `ringkasanAnggota()`), tabel di layar lebar, kartu di layar sempit.
- `/peta`: halaman penuh, `semuaTitikAnggota()`, klaster marker, pencarian menyaring marker.
- Uji dengan 300 anggota acak di sekitar Medan (Electron 22 / Node 16): 13 halaman,
  cari "Sari Nas" → 1 hasil lewat URL tanpa kehilangan fokus, penyaring Meninggal, peta
  16 klaster + 8 marker tunggal untuk 301 titik, cari "Budi" menyaring 13 marker dan
  popup terbuka saat hasil diklik, keterangan otomatis mengikuti jenis tapi tidak menimpa
  yang diketik sendiri, 360px tanpa geser samping (baris halaman dibuat membungkus).

## Sisipan — Penyetor & tim pengutip (langkah 1 dari 3, 18 September 2026)

Kolom `penyetor_anggota_id` di transaksi dan `pengutip` di anggota (migrasi 0002). Form
catat mendapat kolom *Disetor oleh / Diserahkan oleh* (pilihan bisa cari, pengutip di
kelompok teratas, bawaan *Bendahara (sendiri)*); kartu & Buku Kas menyebutnya; penyaring
di Catatan Kas & Laporan; **Rekap per Penyetor** di Laporan dan cetak ringkas; riwayat
membandingkan "Penyetor". Uji Electron 22 / Node 16: tandai pengutip → badge dan penyaring
*Tim pengutip (1)*; catatan disetor Rahmat → kartu *Disetor oleh Bpk. Rahmat Hidayat*;
label uang keluar *Diserahkan oleh*; penyaring `?penyetor=1` → 1 catatan; rekap Bendahara
12 catatan / Rahmat 1; ubah penyetor → riwayat *Penyetor Bpk. Rahmat Hidayat → Bendahara*.
Tes `rekapPenyetor` (38 tes).

**Langkah 2 — setoran kolektif** (`docs/02` §5.1b): migrasi 0003 (`periode`, `setoranId`,
tabel `setoran`, isi periode catatan lama). Uji Electron 22 / Node 16: PM01 terkunci
50.000, periode Oktober, penyetor Rahmat, 4 anggota dicentang (Eko 3 bulan) → ringkasan
*4 anggota · 6 catatan · Rp 300.000*, `SI-2026-0001`, Eko mendapat KM-0010/0011/0012 untuk
Okt/Nov/Des; Budi yang bayar September tampil *Sudah bayar September 2026 · KM-2026-0007*
hanya saat periode September; mengulang Oktober → 4 abu-abu, November → Eko abu-abu;
tanda terima 12 baris → PDF; Buku Kas: subjudul *Setoran SI-2026-0001 · disetor oleh …*
+ subtotal; hapus setoran → 0 catatan hidup, 6 entri Dihapus di Riwayat dengan Kembalikan;
360px tanpa geser samping. 40 tes (periode eksplisit, tambahBulan).

**Perombakan setoran kolektif (banyak jenis, modal anggota)** — `docs/02` §5.1b diperbarui.
Uji Electron 22 / Node 16: jenis utama Iuran Wajib (kunci 50.000, Desember), modal
"centang semua" menambah 6 anggota, Budi + Iuran Tahunan 120.000 + Iuran Duka 2 almarhum
× 10.000, kartu tanpa nama 4 orang → *7 anggota · 9 catatan · Rp 640.000*; DB: Budi
KM-0034 Des, KM-0035 "Iuran Tahunan — 2026", KM-0036 "Iuran duka alm. Nenek Sumi & alm.
Budi Santoso" 20.000; tanpa nama "… — Desember 2026 (4 orang)" 200.000. Temuan: kunci
nominal harus dibandingkan per satuan untuk catatan gabungan; migrasi yang membangun ulang
tabel butuh `PRAGMA foreign_keys=OFF` **sebelum** transaksi migrasi (diatur di `db/index.ts`,
diperiksa `foreign_key_check` sesudahnya). Nama PM12 → "Iuran Duka / Kemalangan" (migrasi 0005).

**Jenis kelamin & keluarga saat tambah anggota** (migrasi `0007_jenis_kelamin.sql`): kolom
`jenis_kelamin` (`L`/`P`, boleh kosong) di `anggota` dan `anggota_keluarga`. Form Tambah
Anggota memuat bagian *Keluarga / tanggungan* (nama, hubungan, jenis kelamin; disimpan
satu transaksi bersama anggota lewat `skemaAnggotaBaru`); Ubah Anggota mengarahkan ke
halaman Keluarga. Aturan: **Istri selalu perempuan, Suami selalu laki-laki** — pilihan
terkunci di form (`PilihJenisKelamin`) dan dipaksa lagi di action (`jenisKelaminDariHubungan`),
apa pun yang dikirim klien. Pecah KK membawa jenis kelamin tanggungan ke anggota baru. Uji
Electron 22: anggota + 3 keluarga (Istri → P terkunci, Anak → P dipilih, Anak → kosong) →
DB sesuai; ubah Siti (Istri) tombol terkunci; detail anggota menampilkan "Jenis kelamin".

**Form catat — "Dari anggota" & jumlah**: label "Dari siapa" → "Dari anggota (boleh kosong)"
dengan kotak info: isi bila dari satu anggota; kutipan banyak anggota → kosongkan dan tulis
ringkasan di keterangan, atau pakai Catat Iuran Kolektif (tautan). Petunjuk Jumlah Uang
menyesuaikan: nominal terkunci + tanpa nama → kolom bisa diisi total, harus kelipatan nominal
(petunjuk menghitung "= 12 orang"); dengan nama tetap terkunci. Uji Electron 22: Iuran Wajib
tanpa nama Rp 600.000 tersimpan (KM-2026-0042), Rp 75.000 ditolak, dengan nama Dewi tetap
`readOnly` 50.000.

**Peta di Windows 7, tautan Google Maps, bilah muat** (19 September 2026): laporan pemilik —
peta OSM kosong di paket `.exe` pada Windows 7. Penyebab yang paling masuk akal: toko
sertifikat Windows 7 tanpa akar Let's Encrypt (Chromium 108 memakai toko Windows). Solusi:
ubin lewat `/api/ubin/{z}/{x}/{y}` dengan cache di folder data (`docs/02` §5.1d) — sekaligus
peta tetap tampil offline untuk area yang pernah dibuka. Tautan peta di detail & daftar
anggota → Google Maps. **Tirai muat satu layar** (`kerangka/TiraiMuat.tsx`, atas permintaan
pemilik): `PemantauNavigasi` menyalakannya saat tautan internal diklik dan mematikannya saat
pathname berubah; `(app)/loading.tsx` menampilkan tirai yang sama sampai isi halaman tiba.
Temuan: pathname berubah saat batas loading tampil (rute sudah di-prefetch), bukan saat isi
tiba — jadi `setAktif(true)` tidak boleh ditunda, kalau tidak tirai tertinggal; kedip halaman
instan dicegah animasi muncul tertunda 100 ms. **Daftar tanggungan** di detail anggota jadi
kartu sendiri (`anggota/DaftarTanggungan.tsx`): avatar inisial, hubungan, jenis kelamin,
umur (`umurTahun`), status meninggal + tanggal, keterangan, dan chip "sudah jadi anggota
sendiri" bertaut ke anggotanya.
Uji Electron 22/Node 16: proxy 200 `image/png` 1.610 B, cache tertulis, ambil kedua 1 ms,
ubin tak valid 400, halaman peta memuat 24 ubin dari `/api/ubin/15/…`, tirai tampil satu layar
saat navigasi diperlambat 1,5 s dan hilang saat tiba (juga tidak tertinggal pada navigasi
instan), tautan detail `google.com/maps?q=3.5916998,98.7858193`, daftar tanggungan 4 orang +
1 pecah tanpa geser samping di 360px.

**Buku Duka + form ramah lansia** (19 September 2026): `docs/02` §5.1e dan `docs/01` §4.
Migrasi `0008_buku_duka.sql` (`kejadian_duka`, `pembayaran_duka`, `anggota.tanggal_nonaktif`).
`lib/duka.ts` + 6 tes aturan wajib (bergabung belakangan, almarhum sendiri, meninggal
sebelumnya, nonaktif dengan/tanpa tanggal, tunggakan mengikuti tarif tiap kejadian).
Uji Electron 22/Node 16 (`uji-duka.js`): menu 8 item; kejadian 1 "Bpk. Karim" 10 Jun 2024
Rp 5.000 lewat kalender inline di panel; kejadian 2 dipilih dari data (Nenek Sumi → nama,
"Orang Tua dari Budi Santoso", tanggal terisi) tarif bawaan 5.000 diubah 7.000; kejadian 1
wajib 4 (Budi, Dewi, Fitri nonaktif sejak 2025-02, Gani meninggal 2024-12) dan 2 tidak wajib
(Eko bergabung 2025-07, Cahyo 2026-09); centang Dewi → DB + kepala 1/4; tandai semua → 4;
hapus centang Budi → 3; detail Budi "Menunggak 2 kejadian Rp 12.000" (5.000 + 7.000); saring
nunggak-duka: Budi 2, Dewi 1, Eko 1; cetak tunggakan kejadian 2: 3 baris. Form catat:
kalender inline, tanpa Hari Ini/Kemarin, footer `sticky`, tepi input 2px `#8a93a6`.

**Tunggakan lama & centang di detail anggota** (19 September 2026): `docs/02` §5.1e. Model
pertama (satu angka per anggota) ditolak pemilik: buku manual mencatat per kelompok tarif
("6 × 5.000 pengurus lama, 10 × 7.000 pengurus baru") dan itu harus tampil jelas — diganti tabel
`tunggakan_duka_lama` (migrasi 0010 memindahkan data 0009). Uji Electron 22 (`uji-duka2/3.js`):
centang Karim langsung di detail → DB + ringkasan; migrasi 0010 memindahkan baris Dewi 2 ×
5.000; tambah dua baris sekaligus (tarif saran 5.000 terisi) → kartu "6 × Rp 5.000 = Rp 30.000"
dan "10 × Rp 7.000 = Rp 70.000", ringkasan Menunggak 18 · Rp 112.000; bayar 4 dari 6 → sisa 2;
Lunas Semua → baris hilang; bayar 11 dari 10 ditolak; badge daftar "Nunggak duka 12 (termasuk
10 tunggakan lama)".

**Tambah anggota + tunggakan, badge daftar** (19 September 2026): form Tambah Anggota memuat
bagian *Tunggakan iuran duka lama* (baris jumlah × tarif, tarif yang pernah dipakai jadi
bawaan; `skemaAnggotaBaru.tunggakanLama`, disimpan satu transaksi) dan kolom *Tanggal
bergabung* (kosong = anggota lama; terisi = tidak ditagih kejadian sebelumnya). Daftar anggota:
kolom Keadaan hanya satu badge utama (Aktif/Nonaktif/Meninggal) + tag bergaris (Pengutip,
Pecah KK); iuran duka pindah ke kolom sendiri "Iuran duka" (✓ Duka lunas hijau, atau "Nunggak
N duka · Rp X" merah). Uji Electron 22: Dian Permata + 2 baris (6 × 5.000, 10 × 7.000) tersimpan,
badge "Nunggak 18 duka Rp 112.000"; baris jumlah 0 ditolak dan anggota tidak tersimpan; Hasan
Baru bergabung 2026-09-01 → kolom duka "–"; 360px tanpa geser samping.

**Data RT** (19 September 2026): `docs/02` §5.1d2. Uji Electron 22 (`uji-rt.js`): tambah RT 01–03
(saran nama otomatis), nama kembar ditolak, ubah nama, pilih RT di form Ubah Anggota → badge
"RT 01" di tabel dan detail, penyaring `?rt=1` (1 baris) dan `?rt=tanpa` (7), hapus RT terpakai
nonaktif, hapus RT kosong berhasil.

**Tabel catatan & urutan** (19 September 2026): `docs/01` §4, `docs/02` §5.1d1. Uji Electron 22
(`uji-tabel.js`, 60 catatan dengan tanggal acak): bawaan "Uji tabel 60, 59, 58…" (dicatat
terbaru) walau tanggalnya 22/15/08/01 Sep; klik Tanggal → 22 Sep semua, klik lagi → 01 Sep;
halaman 2 mempertahankan `urut=tanggal-asc`; laporan memakai tabel + halaman yang sama;
cetak Buku Kas urut "Uji tabel 1, 2, 3, 4"; 360px kartu tanpa geser samping.

**Pilihan modal & bilah lengket** (19 September 2026): `docs/01` §4. `PilihanModal` mengganti
`PilihanCari` di 10 berkas (API sama + `judul`). Uji Electron 22 (`uji-modal.js`): modal judul
"Pilih dari daftar"/"Untuk apa uangnya?", fokus langsung di kotak cari, overlay rgba(0,0,0,.6),
cari "wajib" → 1 cocok, pilih menutup modal, buka lagi terpilih bercentang; gulir 900px → bilah
jenis di y=64 dan badge "Sabtu, 19 September 2026" tampil saat kalender di luar layar; nama
bebas "Warga Baru" lewat modal; filter Catatan Kas memakai modal dengan "Semua untuk apa";
360px modal 328px tanpa geser samping.

**Biaya kutip otomatis** (22 September 2026): `docs/02` §5.1f. Migrasi 0012, seed PK11 (jenis
bawaan kini 23). Tes service `biaya-kutip.test.ts` (4 tes, DB sementara, `server-only` di-stub):
bruto tetap + anak 10%; ubah induk → anak ikut; matikan → anak terhapus, nyalakan → dibuat
ulang; hapus/kembalikan induk; anak ditolak diubah langsung; jenis tanpa persen tanpa anak.
Uji Electron 22 (`uji-kutip.js`): PM12 diset 10% di Jenis Uang (badge tampil); catat Rp 100.000
via Rahmat → KM-2026-0001 100.000 + KK-2026-0001 10.000 "Biaya kutip 10% — KM-2026-0001"
otomatis, nama pihak pengutip, tabel: badge Otomatis tanpa menu, ringkasan 100.000 / 10.000 /
90.000; ubah induk 150.000 → anak 15.000; halaman ubah anak menolak; setoran 3 × 10.000 →
satu KK 3.000 "Biaya kutip 10% setoran SI-2026-0001", detail setoran menampilkannya; hapus
setoran → semua terhapus.

**Sidebar tablet & tombol Kembali**: sidebar penuh 240px di laptop dan desktop (≥ 1024px);
di 768–1023px sidebar ikon melebar ke 240px saat
kursor/fokus keyboard berada di atasnya (menimpa isi, bukan menggeser; `z-20` di atas header)
sehingga nama menu terbaca sebelum diklik. Halaman Catat dan Catat Iuran Kolektif memiliki
tombol **Kembali** (`TombolKembali`, ke `/catatan`) di kepala halaman.

**Langkah 3 — detail anggota** (`docs/02` §5.1c): `/anggota/[id]` dengan matriks periode dan
riwayat; nama di daftar, popup peta, dan halaman keluarga menautkannya. Uji: setoran Eko
Jul–Sep → matriks 2026 `––––––✓✓✓···` (Okt–Des "belum jatuh tempo"), Iuran Tahunan
per tahun, riwayat 6 catatan dengan tautan setoran, 360px tanpa geser samping. Bug yang
tertangkap lewat uji ini: kode jenis buatan pengguna bentrok dengan bawaan baru (PM10),
seed melewati Iuran Tahunan — diperbaiki (kode `UMxx/UKxx` + migrasi 0004); pada database
uji `UM10 Arisan Bulanan` dan `PM10 Iuran Tahunan` kini sama-sama ada (23 jenis).

## Fase 9 — Electron

Ikuti `docs/03` seluruhnya, dan `docs/05` untuk Windows 7.

```
electron/{main.js,preload.js,memuat.html}       # jalankan-server.js & polyfill sudah ada sejak Fase 1
scripts/salin-standalone.mjs
build/icon.ico
```

Urutan yang disarankan:

1. Jalankan `next build` dan pastikan `.next/standalone/server.js` bisa dijalankan manual
   dengan `node` — sebelum menyentuh Electron sama sekali.
2. Baru bungkus dengan Electron dalam mode pengembangan.
3. Terakhir `electron-builder`.

**Bukti selesai:** seluruh daftar periksa di `docs/03` §9, terutama pemasangan di komputer
bersih tanpa Node.js **dan di VM Windows 7 SP1 32-bit**.

**Hasil (18 September 2026):** `electron/{main.js,preload.js,memuat.html,logo.png}`,
`scripts/{salin-standalone,unduh-native,dev-electron}.mjs`, konfigurasi `build` di
`package.json`, `electron-builder` 24.13.3 sebagai devDependency (dependensi baru, alasan:
satu-satunya cara membuat NSIS + portable ia32/x64 dari macOS tanpa Wine).
`npm run dist:win` di macOS menghasilkan `release/AplikasiKasSTM-Setup-0.1.0.exe` (148 MB,
ia32+x64), `AplikasiKasSTM-Portable-0.1.0-ia32.exe` (72 MB), `-x64.exe` (76 MB), dan
`-Portable-0.1.0.exe` gabungan. Isi paket diperiksa: `resources/standalone/` berisi
`server.js`, `drizzle/` (9 migrasi), `.next/static`, `public`, dan `better_sqlite3.node`
yang **berbeda per arch** (ia32 2,3 MB / x64 2,9 MB); asar 140 KB tanpa `node_modules`.
Alur proses utama diuji lewat paket macOS (`--mac dir`, prebuild darwin dari uji `docs/05`
§4): layar muat → fork `jalankan-server.js` → migrasi → jendela membuka `/setup`; data di
`Application Support/Aplikasi Kas STM/data/` (`stm.db`, `.secret`, `aplikasi.log`); keluar
mematikan server (log "berhenti, kode 0", port tertutup). Temuan: (1) `productName` harus di
tingkat atas `package.json`, kalau tidak `userData` bernama `stm-management-app`; (2) `files`
harus mengecualikan `node_modules` (asar 306 MB → 140 KB); (3) penyalinan `.node` per arch tidak boleh lewat makro `${platform}` (= platform mesin
pembangun) — paket Windows pertama yang diuji pemilik di Windows 10 x64 gagal 500 "Could not
locate the bindings file"; diganti hook `afterPack` `scripts/pasang-native.js` yang memakai
platform/arch target dan diverifikasi ada di kedua paket. **Belum dilakukan** (butuh mesin Windows): daftar
periksa `docs/03` §9 — pemasangan di komputer bersih, VM Windows 7 SP1 32/64-bit, cetak PDF,
cadangan, portable dari flash disk.

---

## Fase 11 — Rincian Kas per Jenis & urutan cetak

Tanpa perubahan database. Ketentuan di `docs/02` §5.1d1 dan §7.

```
src/lib/dokumen.ts                                   # + 'rincian-jenis', nama berkas, punyaUrutan
src/lib/urut-catatan.ts                              # URUT_CETAK: tanggal-asc | tanggal-desc, bawaan asc
src/lib/rincian-jenis.ts                             # kelompokkanPerJenis (murni)
src/lib/saldo-berjalan.ts                            # saldo berjalan dari sisa awal (murni)
src/server/queries/transaksi.ts                      # catatanPerJenisDalamRentang(rentang, penyaring, urut)
src/server/queries/riwayat.ts                        # perubahanDalamRentang(rentang, urut)
src/server/queries/jenis.ts                          # ambilJenis (keterangan penyaring di kop)
src/components/keuangan/cetak/DokumenRincianJenis.tsx
src/components/keuangan/cetak/DokumenBukuKas.tsx     # urut terbaru dulu: saldo dihitung naik lalu dibalik
src/components/keuangan/cetak/BilahCetak.tsx         # pilihan Terlama dulu / Terbaru dulu
src/app/cetak/[dokumen]/page.tsx
src/components/laporan/MenuCetak.tsx                 # pilihan dokumen keempat
```

Pengelompokan per jenis dikerjakan di server: satu query catatan dengan urutan
`arah (masuk dulu), jenis.urutan, jenis.nama, tanggal, dibuatPada, id` dan penyaring
`kondisiPenyaring` yang sama dengan rumus laporan. Subtotal dijumlahkan dari baris (bilangan bulat,
jadi persis), dan tes memastikan hasilnya sama dengan `rincianPerJenis` (`sum()` SQL) untuk rentang
dan penyaring yang sama.

**Bukti selesai:**

- Tes `rincian-jenis.test.ts` (SQLite in-memory):
  - subtotal per jenis = `rincianPerJenis`;
  - jumlah seluruh subtotal masuk/keluar = `ringkasanPeriode` masuk/keluar, dengan dan tanpa
    penyaring jenis;
  - catatan di tanggal pertama dan terakhir rentang ikut;
  - jenis tanpa catatan tidak muncul.
- Uji Electron 22 dengan sekitar 300 catatan:
  - `rincian-jenis` potret tercetak via `printToPDF`;
  - subjudul jenis tidak terpisah dari baris pertamanya di pergantian halaman;
  - rekap = kartu Laporan;
  - penyaring satu jenis hanya mencetak jenis itu, dan kalimat "tidak ikut disaring" muncul.
- Urutan:
  - bawaan terlama dulu di Buku Kas, Rincian per Jenis, dan daftar perubahan Berita Acara;
  - *Terbaru dulu* membalik baris, dan saldo berjalan per baris tetap sama dengan versi
    terlama dulu;
  - mengganti urutan di halaman Laporan tidak mengubah urutan cetakan.

**Hasil (9 Desember 2026):**

- **Tes.** `npm test` 69 lulus, termasuk:
  - `rincian-jenis.test.ts` (4 tes, DB sementara, `server-only` di-stub). Subtotal = `rincianPerJenis`
    dan total = `ringkasanPeriode`, tanpa penyaring maupun dengan penyaring jenis, cara bayar, dan
    penyetor. Tanggal 1 dan 31 ikut. Catatan terhapus dan catatan di luar rentang tidak ikut. Jenis
    tanpa catatan tidak muncul. *Terbaru dulu* hanya membalik baris di dalam jenis.
  - `saldo-berjalan.test.ts`.
  - Tes penyetor baru di `laporan-rumus.test.ts`.
- **Pemeriksaan kode.** `typecheck` dan `lint` bersih.
- **Uji Electron 22** (folder data sementara, 302 catatan Maret 2026 + 1 sebelum + 1 sesudah, `printToPDF` A4,
  halaman PDF dirender lewat PDFKit lalu diperiksa visual):
  - **`rincian-jenis`:**
    - 13 halaman potret; judul kolom berulang di setiap halaman.
    - Rekap: Masuk Rp 21.500.000 (243), Keluar Rp 4.610.000 (57), Sisa Kas Awal Rp 3.250.000,
      Sisa Kas Akhir Rp 20.140.000. Semuanya sama dengan kartu Laporan.
    - Penyaring Santunan: hanya jenis itu, "Hanya menampilkan: Jenis: Santunan Duka / Kemalangan",
      dan kalimat "tidak ikut disaring" muncul.
    - Penyaring penyetor: Rp 4.490.000 + Rp 810.000 = Rp 5.300.000 (60 catatan), sama dengan
      hitungan SQL langsung; Sisa Kas Akhir tetap Rp 20.140.000.
  - **Buku Kas terbaru dulu:** baris pertama 31 Mar dengan saldo Rp 20.140.000, berikutnya
    Rp 19.975.000 (= −165.000), dan baris jumlah tetap Rp 20.140.000.
  - **Bilah cetak:** klik *Terbaru dulu* → URL `urut=tanggal-desc&cetak=0` tanpa dialog cetak,
    `aria-pressed` berpindah, baris pertama menjadi 31 Mar. Laporan Ringkas tanpa pilihan urutan.
  - **Menu Cetak:** dari `/laporan?…&urut=tanggal-desc&hal=2&n=50`, keempat tautan cetak tanpa
    `urut`, `hal`, dan `n`.
- **Temuan saat uji:**
  - Baris subtotal bisa terlempar sendirian ke halaman berikutnya. Diperbaiki dengan
    `.kelompok-jenis tr.total { break-before: avoid }`, dan sudah diverifikasi: subtotal kini
    membawa baris terakhirnya.
  - Pada data uji, subjudul jenis tidak pernah jatuh di dasar halaman. Aturan
    `h3 { break-after: avoid }` terpasang, tetapi kasus itu belum terlihat langsung.
- **Perbaikan bug lama.** `ringkasanPeriode` tidak menganggap penyetor sebagai penyaring, sehingga
  Sisa Kas Akhir di Laporan yang disaring per penyetor ikut tersaring (salah). Diperbaiki lewat
  `adaPenyaring()`, dan ditambah tes.
- **Sengaja tidak diubah:** Laporan Ringkas dan Berita Acara cetak masih mengabaikan penyaring
  penyetor (perilaku Fase 7). Rincian per Jenis mengikuti penyaring layar selengkapnya.

---

## Fase 12 — Sisa Kas Tahun Sebelumnya & Tutup Buku

Aturan di `docs/02` §5.8, §5.5, §6.2a, §7. Tampilan di `docs/01` §5.10.

```
drizzle/0014_tutup_buku.sql                          # tutup_buku, tutup_buku_log, sisa_awal_pindahan
src/server/db/schema.ts
src/lib/sisa-kas.ts                                  # label sisa kas tahun sebelumnya & asal (murni)
src/server/services/tutup-buku.ts                    # tutup, buka kembali, periksaTutupBuku, pindahkan, batalkan
src/server/services/tutup-buku.test.ts
src/server/services/laporan.ts                       # asalSisaAwal, status buku untuk cetakan
src/server/services/penguncian.ts                    # pesan Tutup Buku vs Kunci Catatan
src/server/services/transaksi.ts                     # kembalikanCatatan menolak catatan pindahan
src/server/actions/tutup-buku.ts
src/server/actions/pengaturan.ts                     # simpanSaldoAwal & aturPenguncian tunduk Tutup Buku
src/app/(app)/tutup-buku/page.tsx
src/components/tutup-buku/…                          # kartu tahun, daftar tahun, alur 3 langkah, pindahkan
src/components/keuangan/cetak/DokumenTutupBuku.tsx
src/components/keuangan/cetak/{DokumenRingkas,DokumenBukuKas,DokumenRincianJenis,DokumenPemeriksaan}.tsx  # label asal, Sementara
src/components/pengaturan/…                          # hapus KartuSaldoAwal, Tutup Pembukuan → Kunci Catatan
src/components/beranda/…                             # pengingat & peringatan penjaga
```

Urutan yang disarankan:

1. Skema dan migrasi.
2. Service beserta tesnya.
3. Label asal di laporan dan cetakan yang sudah ada.
4. Halaman Tutup Buku.
5. Pindahkan catatan.
6. Berita Acara Tutup Buku.

**Data pemilik:** sisa tahun lalu sekarang tercatat sebagai catatan "Uang Masuk Lain-lain". Setelah
fase ini, pindahkan lewat §5.8c **sebelum** menutup buku 2026. Pemindahan tidak dikerjakan otomatis
oleh migrasi.

**Bukti selesai:**

- Tes `tutup-buku.test.ts` (SQLite in-memory):
  - menutup T mengisi angka beku = `ringkasanPeriode` tahun T, dan sisa akhir T = Sisa Kas Awal
    1 Januari T+1;
  - tahun pertama yang dimulai di tengah tahun memakai `tanggalMulai`;
  - menutup T+1 sebelum T ditolak; menutup saat Pemeriksaan Kas tidak cocok ditolak;
  - `terkunciSampai` = 31 Des T, dan catatan bertanggal 31 Des T ditolak sedangkan 1 Jan T+1
    diterima;
  - buka kembali hanya tahun terakhir dan menurunkan kunci ke 31 Des T−1;
  - Kunci Catatan manual tidak bisa dibuka melewati tahun yang ditutup;
  - `simpanSaldoAwal` ditolak setelah ada tahun ditutup;
  - penjaga mendeteksi perubahan angka (ubah baris langsung lewat SQL);
  - pindahkan catatan: sisa kas sekarang tetap, Uang Masuk tahun itu turun, Pemeriksaan Kas
    COCOK, `kembalikanCatatan` ditolak; batalkan pemindahan mengembalikan semuanya.
- Uji Electron 22:
  - pindahkan catatan Lain-lain di database salinan pemilik → sisa kas Beranda tidak berubah;
  - alur Tutup Buku 2026 tiga langkah, dengan dan tanpa uang nyata;
  - Berita Acara Tutup Buku tercetak dengan terbilang benar;
  - laporan Januari 2027 menampilkan *"hasil Tutup Buku 2026"* di kartu dan ketiga cetakan;
  - Buku Kas Desember 2026 – Januari 2027 memuat baris pemisah tahun;
  - cetakan rentang 2027 bertanda Sementara;
  - pengingat Beranda muncul pada tanggal sistem 2 Januari 2027;
  - buka kembali dengan PIN salah ditolak;
  - 360px tanpa geser samping.

**Hasil (9 Desember 2026):** `npm test` → 85 tes lulus (8 di `tutup-buku.test.ts`, 8 di
`sisa-kas.test.ts`, tambahan di `dokumen.test.ts`); `typecheck` dan `lint` bersih. Migrasi 0014
hanya `CREATE TABLE`.

Uji Electron 22 memakai **data sintetis** yang meniru kasus pemilik, dengan tahun digeser satu ke
belakang karena tanggal sistem masih Desember 2026: mulai 6 Jan 2025, sisa 2024 Rp 4.250.000
tercatat sebagai "Penerimaan Lain-lain" (KM-2025-0001), 2025 = tahun yang ditutup, 2026 = tahun
berjalan. Jadi "Tutup Buku 2026 / Januari 2027" di daftar bukti diuji sebagai "2025 / Januari 2026",
dan pengingat Beranda diuji lewat tahun 2025 yang belum ditutup (bukan tanggal sistem 2 Jan 2027).
Database salinan pemilik tidak dipakai; `data/` di repo tidak berisi catatan Lain-lain.

- Pengingat Beranda *"Buku tahun 2025 belum ditutup."* muncul, lalu hilang setelah ditutup.
- Pindahkan: daftar bawaan menampilkan KM-2025-0001 Rp 4.250.000; pratinjau 0 → 4.250.000, Uang
  Masuk 2025 14.330.000 → 10.080.000, sisa kas 14.285.000 tetap; Riwayat menandai catatan
  pindahan; Pemeriksaan Kas *"Sisa kas tahun 2024 (diisi manual)"*, Cocok.
- Alur tiga langkah: kartu 4.250.000 / 10.080.000 / 3.065.000 / 11.265.000; uang nyata
  11.200.000 → *"Uang nyata Rp 65.000 lebih sedikit dari catatan."*; tutup ulang tanpa uang
  nyata juga berhasil. Dua cacat ditemukan dan diperbaiki: layar selesai membaca tahun berikutnya
  setelah halaman disegarkan (sekarang memakai hasil aksi), dan *"rp"* huruf kecil di langkah 3.
- Buka kembali: PIN salah → *"PIN salah."*; PIN benar → *Dibuka kembali* beserta alasannya.
- Berita Acara Tutup Buku 2025: terbilang *"sebelas juta dua ratus enam puluh lima ribu rupiah"*;
  rincian per jenis menjumlah ke angka beku. Tanda tangan pindah utuh ke halaman 2.
- Januari 2026: kartu Laporan *"Hasil Tutup Buku 2025"*; Ringkas, Rincian per Jenis, dan
  Pemeriksaan menulis *"Sisa kas per 1 Januari 2026 — hasil Tutup Buku 2025"* dan
  *"Sementara — buku tahun 2026 belum ditutup."*
- Buku Kas 1 Des 2025 – 31 Jan 2026: baris *"Sisa kas akhir 2025 (Tutup Buku 9 Desember 2026)"*
  dan *"Sisa kas awal 2026"*, saldo berlanjut 11.265.000 → 11.440.000.
- BA untuk 2026 (belum ditutup) dialihkan ke halaman Tutup Buku dengan pesan.
- Pengaturan: kartu Saldo Awal hilang; Kunci Catatan tidak bisa dibuka melewati 31 Des 2025.
- 360px tanpa geser samping di Tutup Buku, Beranda, dan Laporan.

---

## Fase 10 — Pengujian & panduan

Buat pengujian untuk bagian yang salahnya tidak terlihat:

| Berkas | Yang diuji |
| --- | --- |
| `rupiah.test.ts` | Format dan terbilang, termasuk 0, satuan, belasan, dan miliar |
| `tanggal.test.ts` | Rentang periode, termasuk minggu lintas bulan dan tahun |
| `laporan.test.ts` | Seluruh rumus §6.2, dengan data di batas rentang |
| `nomor-bukti.test.ts` | Urutan berlanjut dan tidak memakai ulang nomor terhapus |
| `pin.test.ts` | Penolakan PIN mudah, jeda bertambah, kode pemulihan |

Lalu dua panduan berbahasa Indonesia untuk dicetak:

- `docs/PANDUAN-PEMASANGAN.md` — cara memasang, termasuk langkah melewati peringatan
  SmartScreen, dengan gambar.
- `docs/PANDUAN-PEMAKAIAN.md` — dua halaman, satu kalimat per langkah: cara membuka,
  mencatat uang masuk, mencatat uang keluar, mencetak laporan bulanan, membuat cadangan,
  dan apa yang harus dilakukan bila salah input.

**Bukti selesai:**

```bash
npm run typecheck && npm run lint && npm test && npm run dist:win
```

Keempatnya bersih.

**Hasil (9 Desember 2026):** `typecheck`, `lint`, `npm test` (98 tes), dan `dist:win` bersih;
`release/` berisi `AplikasiKasSTM-Setup-0.3.4.exe` (ia32 + x64) dan tiga portable.

Sebagian besar tes di tabel sudah ada sejak fase sebelumnya. Fase ini menambal celahnya:

| Berkas | Tambahan |
| --- | --- |
| `rupiah.test.ts` | "seribu" hanya di kelompok ribuan (101.000, 1.001.001.001), angka negatif |
| `tanggal.test.ts` | Minggu melintasi pergantian bulan, termasuk Februari kabisat |
| `laporan.test.ts` (baru) | Service di atas database sungguhan: ubah/hapus/kembalikan → Pemeriksaan Kas COCOK dan sama dengan Beranda; penyaring metode dan pencarian tidak menggeser Sisa Kas Awal/Akhir; jumlah diubah atau baris dihapus langsung lewat SQL → TIDAK COCOK. Rumus murni tetap di `laporan-rumus.test.ts` |
| `nomor-bukti.test.ts` | Tidak ditambah; urutan, nomor terhapus, dan 9999 → 10000 sudah teruji |
| `pin.test.ts` | Urutan yang memuat 0 (012345, 543210), huruf |
| `kunci.test.ts` (baru) | `bukaKunci` dan `pulihkanPin` lewat database: jeda 1/5/15 menit tersimpan, PIN benar ditolak selama jeda, PIN bukan 6 angka tidak dihitung, kode pemulihan salah ikut dihitung, kode benar mengganti PIN dan membatalkan kode lama |

Panduan: `docs/PANDUAN-PEMASANGAN.md` (syarat SP1, pilihan berkas, SmartScreen dan peringatan
Windows 7, pengaturan awal bergambar dari `docs/tangkapan-layar/`, letak data, pembaruan,
pindah komputer, portable dengan `stm-portable.txt`, masalah umum) dan
`docs/PANDUAN-PEMAKAIAN.md` (membuka, catat masuk/keluar, cetak bulanan, cadangan, salah input,
Tutup Buku akhir tahun).

**Belum:** gambar layar SmartScreen dan wizard pemasang. Keduanya hanya bisa diambil di
Windows, bersamaan dengan daftar periksa `docs/03` §9. Nama tombol pemasang ditulis dua bahasa
karena bahasanya mengikuti Windows. "Penyisiran UI" di tabel tidak punya rincian di bagian ini
dan tidak dikerjakan terpisah; halaman yang disentuh Fase 11–12 sudah diperiksa di 360px.

---

## Aturan kerja

1. **Jangan membuat pola baru** bila polanya sudah ada di berkas lain.
2. **Jangan menambah dependensi** di luar `CLAUDE.md` tanpa menuliskan alasannya.
3. **Jangan menjalankan `electron-rebuild` sebelum Fase 9** — akan merusak `npm run dev`.
   Untuk menguji di runtime Node 16, pakai salinan terpisah seperti di `docs/05` §4.
4. **Jangan menaikkan versi yang dikunci di `docs/05` §2.** Setiap menaikkan versi paket
   lain, ulangi uji `docs/05` §4.
5. **Setiap akhir fase**, laporkan: berkas yang dibuat/diubah, bukti selesai yang
   dijalankan beserta hasilnya, dan hal yang sengaja ditunda.
6. **Bila dokumen bertentangan dengan kenyataan kode, tanyakan.** Jangan menebak.
