# 01 — Produk dan Antarmuka

## 1. Untuk siapa aplikasi ini

Pengguna tunggalnya adalah **bendahara STM**: umumnya berusia 40–70 tahun, memakai
komputer untuk hal-hal dasar saja, dan tidak punya siapa pun untuk dimintai bantuan
teknis di rumah. Ia membuka aplikasi ini satu sampai dua kali seminggu, biasanya setelah
pertemuan warga, untuk mencatat uang yang masuk dan keluar.

Sesekali laptopnya dipinjam pengurus lain untuk melihat laporan — tapi aplikasinya tetap
satu akun. Tidak ada peran, tidak ada hak akses bertingkat.

Dua hal yang menentukan seluruh keputusan desain di dokumen ini:

- Kalau ia tersesat sekali saja, ia akan kembali ke buku tulis.
- Kalau angkanya salah dan ia baru tahu saat rapat, kepercayaannya hilang permanen.

## 2. Prinsip yang mengikat

### P1 — Modern tapi tenang

"Modern" di sini bukan berarti ramai. Artinya: tipografi bersih, ruang kosong yang cukup,
sudut membulat, bayangan halus, satu warna aksen, animasi singkat. Bukan gradien warna-warni,
bukan glassmorphism, bukan ikon di setiap baris.

Rujukan rasa: aplikasi perbankan modern yang tenang — bukan dasbor analitik.

### P2 — Bahasa orang awam

Kata berikut **dilarang muncul** di layar: debit, kredit, jurnal, posting, ledger, neraca,
akun, entri, void, sync, submit, dashboard, filter.

| Alih-alih | Tulis |
| --- | --- |
| Pemasukan / Debit | **Uang Masuk** |
| Pengeluaran / Kredit | **Uang Keluar** |
| Saldo | **Sisa Uang Kas** |
| Kategori / Akun | **Untuk Apa** (di form) / **Jenis** (di laporan) |
| Periode | **Rentang Tanggal** |
| Dashboard | **Beranda** |
| Filter | **Tampilkan** |
| Transaksi | **Catatan** |
| Submit | **Simpan** |

### P3 — Satu layar, satu tugas

Tidak ada tab di dalam halaman. Tidak ada wizard bertingkat kecuali pengaturan awal.
Form pencatatan adalah satu kolom vertikal dari atas ke bawah, **juga di layar lebar** —
mata yang lelah membaca satu jalur lurus jauh lebih mudah daripada zig-zag dua kolom.

### P4 — Target sentuh besar

- Ukuran font dasar **16px**, teks utama form **17px**.
- Tinggi minimum input dan tombol: **48px**; tombol aksi utama **56px**.
- Jarak antar field: **20px**.
- Tidak ada teks di bawah 13px di mana pun, termasuk keterangan kecil.

### P5 — Uang selalu terbaca penuh

- Selalu `Rp 1.250.000`. Tidak pernah `1,2jt`, `1.25M`, atau `Rp1250000`.
- Uang masuk **hijau**, uang keluar **merah**, konsisten di seluruh aplikasi termasuk grafik.
- Di form, di bawah kolom jumlah muncul **terbilang** otomatis:
  *"Satu juta dua ratus lima puluh ribu rupiah"*. Ini pencegah salah nol yang paling efektif.

### P6 — Konfirmasi yang menyebutkan isinya

Dialog hapus tidak boleh berbunyi "Yakin hapus data ini?". Harus:

> **Hapus catatan ini?**
> Uang Keluar · Santunan Duka
> 20 Januari 2026 · **Rp 2.000.000**
> Kel. Sitorus
>
> Catatan yang dihapus tetap tersimpan di Riwayat dan bisa dikembalikan.

### P7 — Pesan kesalahan berupa kalimat dan jalan keluar

Bukan `Required`. Melainkan:
*"Jumlah uang belum diisi. Tulis dulu berapa rupiah uangnya."*

### P8 — Tidak ada jalan buntu

Setiap halaman kosong punya gambar sederhana, satu kalimat penjelasan, dan satu tombol
untuk melangkah. Setiap kegagalan menyarankan tindakan. Tidak pernah ada layar yang hanya
berisi kode kesalahan.

## 3. Sistem desain

Ditulis sebagai token di `src/app/globals.css` memakai `@theme` Tailwind 4, lalu dipakai
lewat kelas utilitas. Jangan menulis nilai warna mentah di komponen.

### Warna

| Token | Terang | Gelap | Untuk |
| --- | --- | --- | --- |
| `--color-bg` | `#F7F8FA` | `#0F1115` | Latar halaman |
| `--color-surface` | `#FFFFFF` | `#171A21` | Kartu, panel |
| `--color-border` | `#E6E8EC` | `#262A33` | Garis pemisah |
| `--color-text` | `#111827` | `#F3F4F6` | Teks utama |
| `--color-muted` | `#6B7280` | `#9BA3AF` | Teks pendukung |
| `--color-primary` | `#1D4ED8` | `#3B82F6` | Aksen, tombol utama |
| `--color-masuk` | `#047857` | `#34D399` | Uang masuk |
| `--color-keluar` | `#B91C1C` | `#F87171` | Uang keluar |
| `--color-warning` | `#B45309` | `#FBBF24` | Peringatan |

Token turunan (ditambahkan saat implementasi, sudah lolos kontras 4.5:1 di kedua mode):

| Token | Terang | Gelap | Untuk |
| --- | --- | --- | --- |
| `--color-primary-fg` | `#FFFFFF` | `#0F1115` | Teks di atas tombol primary — putih di atas `#3B82F6` hanya 3.7:1 |
| `--color-arah-fg` | `#FFFFFF` | `#0F1115` | Teks di atas tombol masuk/keluar — putih di atas hijau/merah terang < 2:1 |
| `--color-primary-hover` | `#1E40AF` | `#60A5FA` | Hover tombol utama (tanpa `color-mix`, lihat `docs/05` §5) |
| `--color-primary-soft` | `#F3F8FF` | `#0B1734` | Latar item menu aktif, kotak kode pemulihan |
| `--color-masuk-soft` | `#ECFDF5` | `#052E22` | Latar badge/banner uang masuk |
| `--color-keluar-soft` | `#FEF2F2` | `#3B0D0D` | Latar badge/banner uang keluar |
| `--color-warning-soft` | `#FFFBEB` | `#3B2506` | Latar banner peringatan |
| `--color-grafik-masuk` / `-keluar` | `#047857` / `#B91C1C` | `#059669` / `#DC2626` | Batang grafik. Di mode gelap token teks terlalu terang untuk batang; pasangan ini lolos pemeriksaan buta warna (ΔE deutan 8,6) |

Satu warna aksen saja. Hijau dan merah **hanya** dipakai untuk arah uang, tidak pernah
untuk hal lain — supaya maknanya tidak kabur.

Mode gelap ikut pengaturan sistem, dengan tombol pengubah di Pengaturan. Bukan fitur
utama, tapi murah untuk disediakan.

### Tipografi

Font **Plus Jakarta Sans** (punya karakter Indonesia yang baik dan terasa modern),
dimuat lewat `next/font/google` dengan `display: 'swap'`, dan **dibundel lokal** karena
aplikasi harus jalan tanpa internet.

| Peran | Ukuran / bobot |
| --- | --- |
| Angka sisa kas | 40px / 700, `tabular-nums` |
| Judul halaman | 24px / 700 |
| Judul kartu | 18px / 600 |
| Teks isi | 16px / 400 |
| Label form | 15px / 600 |
| Keterangan | 13px / 400, warna `muted` |

Semua angka uang memakai `font-variant-numeric: tabular-nums` supaya kolom nominal
berbaris rapi.

### Bentuk dan jarak

- Radius: kartu `16px`, input dan tombol `12px`, badge `999px`.
- Bayangan: hanya satu tingkat, `0 1px 3px rgb(0 0 0 / 0.06)`. Tidak ada bayangan tebal.
- Grid jarak kelipatan 4px. Padding kartu `24px`, padding halaman `24px` (`16px` di layar sempit).
- Lebar konten maksimum `1200px`, dipusatkan.

### Gerak

Transisi `150ms ease-out` untuk hover dan buka-tutup. Tidak ada animasi masuk halaman,
tidak ada parallax, tidak ada skeleton yang berkedip lama. Hormati
`prefers-reduced-motion`.

## 4. Kerangka aplikasi

**Form untuk pengguna lanjut usia** (permintaan pemilik, 19 September 2026): kolom isian
bertepi 2px warna `border-kuat` di atas latar `input` putih supaya jelas mana yang bisa
diketik/diklik; tombol pilihan yang belum dipilih juga bertepi kuat. Tanggal di form catat
**tidak** memakai Hari Ini/Kemarin maupun popover: kalender tampil langsung di dalam form,
sudah menunjuk hari ini, dengan panel "Tanggal dipilih" di sampingnya. Tombol Simpan/Batal
**lengket di bawah** form (Batal kiri, Simpan kanan dua kali lebih lebar).

**Pengingat di form catat** (1 November 2026): di samping form Catat ada panel kecil berisi
**sisa uang kas sekarang**, uang masuk/keluar bulan ini, dan **tiga catatan terakhir** (jenis,
nama pihak, tanggal, jam dicatat, nomor bukti, nominal) dengan tautan "Lihat semua". Tujuannya
supaya bendahara tidak perlu membuka Laporan hanya untuk memastikan "tadi sudah dicatat belum"
atau "kasnya tinggal berapa". Saat belum ada catatan, panel berbunyi "Yang Anda isi di bawah ini
menjadi yang pertama". Pada layar lebar (≥ 1280px) panel ini berdiri sebagai kolom kanan yang
lengket; pada layar sempit ia pindah ke atas form. Panel yang sama ada di form
**Catat Iuran Kolektif**.

Supaya angkanya tetap terlihat saat form digulir, bilah lengket di form catat menampilkan
**Kas Rp …** (merah bila kas minus) di samping tanggal terpilih, dan ringkasan lengket di form
setoran kolektif menambahkan baris *"Kas sekarang Rp 11.862.000 → setelah disimpan
Rp 12.062.000"* (sudah memperhitungkan biaya kutip bila dicentang).

**Grafik laporan** (9 Oktober 2026): halaman Laporan memuat dua grafik berdampingan tepat di
bawah kartu ringkasan — **Arus Kas** (batang masuk vs keluar per hari bila rentangnya ≤ 62 hari,
per bulan bila lebih panjang) dan **Saldo Berjalan** (area dari sisa kas awal, garis putus-putus
di angka nol). Satu sumbu Y rupiah, legenda urutan tetap berwarna teks biasa, dan "Lihat sebagai
tabel" untuk yang lebih suka angka. Dokumen cetak Laporan Ringkas memuat grafik yang sama
ditambah batang mendatar komposisi per jenis — digambar sebagai **SVG polos**, bukan Recharts,
supaya tidak pernah tercetak kosong.

**Pilihan lewat modal** (`ui/pilihan-modal.tsx`, menggantikan dropdown combobox; permintaan
pemilik 19 September 2026): setiap pilihan yang bisa dicari terbuka sebagai modal di tengah
layar dengan latar gelap — dropdown dinilai "menyatu dengan latar" oleh pengguna lanjut usia.
Judul modal = pertanyaan kolomnya, kotak cari bertepi biru langsung terfokus, hitungan
"12 pilihan · ketik untuk mencari", tiap pilihan kotak 48px bertepi, yang terpilih biru muda
bercentang, tombol Batal lebar di bawah. Tetap memakai cmdk untuk navigasi keyboard.

**Bilah lengket di form catat**: tombol Uang Masuk / Uang Keluar menempel di bawah header
saat form digulir; begitu kalender tergulung ke atas, tanggal terpilih tampil sebagai badge
teks di bilah itu (tanpa kalender) supaya pengguna yakin tanpa harus gulir balik.

**Daftar catatan berbentuk tabel** (Catatan Kas dan Laporan, permintaan pemilik 19 September
2026): kolom Tanggal · No. Bukti (+ ikon foto bukti) · Keterangan (badge jenis berwarna arah +
teks) · Dari/Untuk (nama pihak bertaut ke anggota, penyetor, nomor setoran) · Masuk · Keluar ·
Dicatat (tanggal + jam input) · menu aksi; baris kaki = subtotal halaman; bilah halaman
"Menampilkan 1–50 dari N". Urutan bawaan **di Catatan Kas: waktu dicatat terbaru dulu**
(sesuai urutan buku manual), sedangkan **di Laporan: tanggal terbaru dulu** karena laporan dibaca
menurut tanggal kejadian. Kepala kolom Tanggal dan Dicatat bisa diklik untuk mengurutkan (klik
lagi membalik arah), tersimpan di URL `?urut=`. Di bawah 768px tetap kartu.

**Tirai muat.** Saat pindah halaman, seluruh layar ditutup tirai tembus pandang berisi ikon
berputar dan "Memuat…" (muncul setelah 100 ms agar halaman instan tidak berkedip). Komputer
tua bisa butuh 1–2 detik per halaman; tanpa tirai pengguna mengira kliknya tidak masuk.

**Menu** (sembilan): Beranda, Catatan Kas, Laporan, Riwayat, Anggota, **Buku Duka**, Jenis Uang,
**Tutup Buku**, Pengaturan. Bilah bawah tetap lima item pertama. Tutup Buku (ikon `BookCheck`,
`/tutup-buku`, Fase 12) di layar sempit dibuka lewat tombol di halaman Laporan dan pengingat di
Beranda.

**Sidebar kiri tetap** selebar 240px di laptop dan desktop (≥ 1024px), menciut jadi ikon saja
di tablet 768–1023px (melebar sementara di atas isi halaman saat kursor berada di atasnya, agar
nama menu terbaca), dan menjadi menu bawah (bottom bar) di bawah 768px. Di menu bawah hanya lima item pertama yang muat
dengan label 13px pada lebar 360px; **Pengaturan pindah ke ikon roda gigi di header**
(di sebelah tombol Kunci) pada lebar itu.

Isi menu — tujuh item (Jenis Uang dipisah dari Pengaturan atas permintaan pemilik,
18 September 2026):

| Ikon | Label | Rute |
| --- | --- | --- |
| `House` | Beranda | `/beranda` |
| `NotebookPen` | Catatan Kas | `/catatan` |
| `FileText` | Laporan | `/laporan` |
| `History` | Riwayat | `/riwayat` |
| `Users` | Anggota | `/anggota` |
| `Tags` | Jenis Uang | `/jenis` |
| `BookCheck` | Tutup Buku | `/tutup-buku` |
| `Settings` | Pengaturan | `/pengaturan` |

Di bilah bawah tetap lima item pertama; Jenis Uang dan Pengaturan lewat ikon di header.
Halaman **Peta Anggota** (`/peta`) berdiri sendiri tanpa sidebar — dibuka dari tombol di
halaman Anggota, kembali lewat tombol di kepala peta.

Header atas berisi nama STM di kiri dan tombol **Kunci** (kembali ke layar PIN) di kanan.
Tidak ada avatar, tidak ada notifikasi, tidak ada pencarian global.

## 5. Halaman

### 5.1 Pengaturan Awal — `/setup`

Hanya muncul sekali, saat database masih kosong. Tiga langkah, satu pertanyaan per layar,
dengan indikator titik di bawah.

1. **"Selamat datang. Apa nama STM Anda?"** — satu input teks.
   Contoh pembantu di bawah: *"Contoh: STM Setia Kawan Blok C"*.
2. **"Siapa nama Anda?"** — satu input teks. Dipakai di laporan sebagai nama bendahara.
3. **"Buat PIN untuk membuka aplikasi"** — enam kotak angka, lalu diminta mengulang.

Setelah selesai muncul layar **Kode Pemulihan**: satu kode 10 karakter dalam kotak besar,
dengan tombol **Salin** dan **Cetak**. Teksnya:

> Simpan kode ini. Kalau suatu saat Anda lupa PIN, hanya kode ini yang bisa membukanya.
> Tulis di buku, atau cetak dan simpan di tempat aman. Kode ini tidak akan ditampilkan lagi.

Pengguna harus mencentang *"Saya sudah menyimpannya"* untuk lanjut. Ini satu-satunya
gesekan yang sengaja dibuat di seluruh aplikasi, dan alasannya kuat: tanpa email dan tanpa
server, kode ini adalah satu-satunya jalan pulih.

### 5.2 Layar Kunci — `/`

Layar penuh, terpusat, tenang. Dari atas: nama STM, sapaan *"Halo, [nama]"*,
enam kotak PIN, lalu **papan angka di layar** 3×4 (angka 1–9, 0, dan tombol hapus).

Papan angka wajib ada. Pengguna bisa memakai keyboard, tapi tombol besar di layar jauh
lebih nyaman dan langsung terbaca maksudnya.

PIN terverifikasi otomatis begitu digit keenam terisi — tanpa tombol "Masuk".
Salah PIN: kotak bergetar singkat, teks merah *"PIN salah. Coba lagi."*

Di bawah: tautan kecil **Lupa PIN?** yang membuka form kode pemulihan.

### 5.3 Beranda — `/beranda`

Urut dari atas:

1. **Kartu sisa kas**, lebar penuh, latar gradien halus warna primary, teks putih.
   Label *"Sisa Uang Kas"*, angka 40px, di bawahnya *"Diperbarui 20 Januari 2026"*.
   Bila minus, kartu berubah merah dan menambah baris peringatan.
2. **Dua tombol besar** berdampingan, tinggi 64px:
   **+ Catat Uang Masuk** (hijau) dan **− Catat Uang Keluar** (merah).
3. **Dua kartu statistik**: Uang Masuk Bulan Ini, Uang Keluar Bulan Ini,
   masing-masing dengan perbandingan bulan lalu dalam kalimat
   (*"Rp 300.000 lebih banyak dari bulan lalu"*), bukan tanda panah persentase.
4. **Grafik batang 12 bulan** (Recharts) — masuk vs keluar tahun berjalan.
   Sumbu Y memakai rupiah penuh. Tooltip memakai format penuh.
5. **Lima catatan terakhir** dalam daftar sederhana, dengan tombol *Lihat semua*.

**Pengingat Tutup Buku** (Fase 12): mulai 1 Januari, bila buku tahun lalu belum ditutup, muncul
banner tenang (warna info) di bawah kartu sisa kas: *"Buku tahun 2026 belum ditutup."* dengan
tombol **Tutup Buku**. Peringatan penjaga (`docs/02` §5.8b butir 8) memakai banner peringatan
yang menetap di tempat yang sama.

### 5.4 Catatan Kas — `/catatan`

Baris filter selalu terlihat, bukan disembunyikan di laci:
tombol cepat **Bulan Ini · Bulan Lalu · Tahun Ini · Pilih Tanggal**, lalu dua dropdown
Jenis dan Untuk Apa, dan kotak pencarian keterangan.

Daftar ditampilkan sebagai **kartu per baris**, bukan tabel rapat:

```
┌─────────────────────────────────────────────┐
│ ↓ Iuran Wajib Anggota          + Rp 1.250.000│
│   Iuran Januari 2026 · Kolektif              │
│   05 Jan 2026 · Tunai · KM-2026-0001    ⋮   │
└─────────────────────────────────────────────┘
```

Kartu terbaca di layar sempit tanpa geser samping, dan jauh lebih mudah dipindai orang
tua daripada tabel sembilan kolom. Menu `⋮` berisi Ubah, Lihat Bukti, Hapus.

Di bawah daftar: tiga angka ringkasan hasil penyaringan (Masuk, Keluar, Selisih),
dihitung di server, bukan dari halaman yang sedang tampil.

Tombol mengambang **+ Catat** di kanan bawah pada layar sempit.

### 5.5 Form Catat — `/catatan/baru` dan `/catatan/[id]/ubah`

Halaman ini memakai **lebar isi yang sama dengan halaman lain** — tidak dipersempit dan tidak
ditengahkan (2 November 2026). Susunannya: form di kartu kiri, panel **Pengingat keadaan kas**
(§5.4) sebagai kolom kanan selebar 22rem yang lengket saat digulir; di bawah 1280px keduanya
bertumpuk, panel di atas form. Halaman ubah memakai susunan yang sama, dengan nomor bukti di
bawah judul dan tombol **Kembali** di kanan judul.

Di dalam form, urutan isiannya tetap. Pada layar lebar (≥ 1024px) beberapa isian yang
berpasangan diletakkan berdampingan supaya form tidak memanjang ke bawah: kalender di sebelah
*Untuk apa / periode / keterangan*, dan *Jumlah Uang* di sebelah *Cara Bayar / Disetor oleh*.

1. **Jenis** — dua tombol besar berdampingan, bukan dropdown: `Uang Masuk` / `Uang Keluar`.
   Terpilih otomatis bila datang dari tombol Beranda.
2. **Tanggal** — default hari ini, dengan tiga pintasan `Hari Ini · Kemarin · Pilih Tanggal`.
3. **Untuk apa uangnya?** — daftar pilihan menyesuaikan jenis.
4. **Keterangan** — terisi otomatis dengan nama jenis yang dipilih dan boleh diubah;
   bila sudah diketik sendiri, ganti jenis tidak menimpanya.
5. **Dari / Untuk siapa** — boleh pilih anggota terdaftar atau ketik nama bebas. Opsional.
6. **Jumlah Uang** — prefix `Rp`, pemisah ribuan otomatis saat mengetik,
   `inputMode="numeric"`. Terbilang muncul di bawahnya.
7. **Cara Bayar** — dua tombol: `Tunai` / `Transfer`.
8. **Foto Bukti** — opsional, dengan area seret-dan-lepas dan tombol pilih berkas.
9. **Simpan** (lebar penuh, 56px) dan **Batal**.

Nomor bukti tidak diminta — dibuat otomatis dan ditampilkan setelah tersimpan.

Setelah simpan: kembali ke daftar dengan toast hijau
*"Tersimpan. KM-2026-0007 · Rp 1.250.000"*.

### 5.6 Laporan — `/laporan`

Panel atas: pilihan rentang sebagai tombol — **Harian · Mingguan · Bulanan · Tahunan ·
Pilih Sendiri** — lalu tanggal acuan. Di bawahnya satu kalimat penegas dengan huruf tebal:
**"Menampilkan 1 Januari 2026 sampai 31 Januari 2026"**.

Isi laporan:

1. **Ringkasan** — enam angka dalam kartu: Sisa Kas Awal, Uang Masuk, Uang Keluar,
   Selisih, Sisa Kas Akhir, Jumlah Catatan.
2. **Rincian Uang Masuk per Jenis** — nama jenis, nominal, bar persentase horizontal,
   jumlah catatan.
3. **Rincian Uang Keluar per Jenis** — sama.
4. **Daftar Catatan** dalam rentang tersebut.

Tombol **Cetak** di kanan atas membuka pilihan empat dokumen (§7 di `docs/02`):
Laporan Ringkas Kas, Buku Kas, **Rincian Kas per Jenis**, Berita Acara Pemeriksaan Kas.
Berita Acara Tutup Buku dicetak dari halaman Tutup Buku. Di samping tombol Cetak ada tombol
**Tutup Buku**.

Di bawah blok ringkasan, teks kecil: *"Sisa Kas Awal dan Akhir menunjukkan uang kas
sebenarnya, jadi tidak ikut disaring oleh pilihan jenis di atas."*

Kartu **Sisa Kas Awal** memuat asal angkanya sebagai teks kecil di bawah nominal (`docs/02`
§6.2a), misalnya *"Hasil Tutup Buku 2026"* atau *"Diisi manual — sisa kas tahun 2025"*. Bila
rentang menyentuh tahun yang belum ditutup, di bawah kalimat penegas rentang ada badge
**Sementara** dengan keterangan *"Buku tahun 2026 belum ditutup"*.

### 5.7 Riwayat — `/riwayat`

Linimasa vertikal per hari. Setiap entri: waktu, aksi (badge **Dibuat** / **Diubah** /
**Dihapus**), nomor bukti, dan ringkasan satu baris.

Entri **Diubah** bisa dibuka untuk melihat perbandingan **Sebelum → Sesudah**, hanya field
yang berubah. Perbandingan dihitung di server dan dikirim siap tampil.

Entri **Dihapus** punya tombol **Kembalikan**.

Di bagian atas, kartu **Pemeriksaan Kas**:
Sisa Kas Awal Pembukuan + Uang Masuk − Uang Keluar = Sisa Kas Seharusnya, dibandingkan dengan
hitungan sebenarnya, ditutup badge **Cocok** atau **Tidak Cocok**. Label "Sisa Kas Awal
Pembukuan" (dulu "Saldo Awal") disertai asalnya, misalnya *"sisa kas tahun 2025, diisi manual"*.

Catatan yang sudah dipindahkan menjadi Sisa Kas Tahun Sebelumnya (`docs/02` §5.8c) tampil
sebagai **Dihapus** dengan keterangan *"Dipindah ke sisa kas tahun sebelumnya"*. Tombol
Kembalikan diganti tautan ke halaman Tutup Buku.

### 5.8 Anggota — `/anggota`

Dirancang untuk ribuan anggota: tabel padat di layar lebar (nomor, nama + HP, alamat,
keadaan, total iuran, keluarga, menu ⋮) dan kartu di layar sempit, **25 per halaman**,
pencarian langsung ke query di server (ditunda 300 ms, ditulis ke URL), tombol Tampilkan
Semua / Aktif / Nonaktif / Meninggal dengan jumlahnya. Tambah/ubah lewat panel geser dari
kanan: nomor anggota (disarankan `A-0001`), nama, HP, alamat + pin peta, status hidup /
meninggal. Tombol **Peta Anggota** membuka `/peta`: seluruh titik dengan klaster
(`leaflet.markercluster`), warna per keadaan, kotak cari yang menyaring marker dan
menerbangkan peta ke hasil yang diklik, popup berisi nomor/nama/alamat/HP dan tautan
Keluarga.

### 5.9 Pengaturan — `/pengaturan`

Satu halaman, beberapa kartu bertumpuk. Tanpa tab.

| Kartu | Isi |
| --- | --- |
| **Identitas STM** | Nama, alamat, nama bendahara, nama ketua, nama sekretaris — untuk kop laporan dan blok tanda tangan (ketua dan sekretaris boleh kosong) |
| **Jenis Uang Masuk & Keluar** | Daftar jenis, bisa tambah/ubah/nonaktifkan. Jenis bawaan tidak bisa dihapus |
| **Keamanan** | Ganti PIN, buat ulang kode pemulihan, kunci otomatis setelah 15 menit |
| **Kunci Catatan** | Kunci catatan sampai tanggal tertentu (penguncian periode, `docs/02` §5.5), bisa dibuka lagi, tetapi tidak sampai ke tahun yang sudah Tutup Buku. Dulu bernama "Tutup Pembukuan"; diganti supaya tidak tertukar dengan Tutup Buku |
| **Cadangan Data** | Buat cadangan sekarang, pulihkan dari berkas, daftar cadangan otomatis |
| **Tentang** | Versi aplikasi, lokasi berkas data, tombol buka foldernya |

Kartu **Saldo Awal** dipindah ke halaman Tutup Buku sebagai **Sisa Kas Tahun Sebelumnya**
(§5.10, Fase 12).

### 5.10 Tutup Buku — `/tutup-buku`

Keputusan pemilik, 9 Desember 2026. Aturannya di `docs/02` §5.8. Satu halaman, kartu bertumpuk,
urut dari atas:

1. **Kartu tahun yang bisa ditutup**, misalnya *"Buku 2026"*:
   - Empat angka: Sisa Kas Awal (dengan asalnya), Uang Masuk, Uang Keluar, Sisa Kas Akhir.
   - Hasil Pemeriksaan Kas (badge **Cocok** / **Tidak Cocok**).
   - Tombol utama **Tutup Buku 2026**. Bila tidak cocok, tombol nonaktif dengan kalimat
     *"Pemeriksaan Kas belum cocok. Periksa Riwayat dulu."* dan tautan ke Riwayat.
2. **Daftar tahun buku**, terbaru di atas. Setiap baris:
   - tahun dan badge **Ditutup {tanggal}** / **Dibuka kembali** / **Belum ditutup**;
   - sisa awal → sisa akhir;
   - tombol **Cetak Berita Acara** (hanya yang ditutup);
   - menu **Buka Kembali** (hanya tahun terakhir yang ditutup).
   - Bila angka berubah setelah ditutup, baris itu memuat peringatan penjaga.
3. **Sisa Kas Tahun Sebelumnya** (pengganti kartu Saldo Awal di Pengaturan):
   - Isi: nominal dan tanggal mulai pembukuan, beserta labelnya (*"Sisa kas tahun 2025"*).
   - Selama belum ada tahun yang ditutup: bisa diubah, dengan peringatan bahwa mengubahnya
     mengubah semua laporan.
   - Setelahnya: hanya tampil, dengan kalimat *"Terkunci karena buku 2026 sudah ditutup."*
4. **Pindahkan dari Catatan Kas**: kartu lipat, hanya selama belum ada tahun yang ditutup.
   - Judul: *"Sisa tahun lalu terlanjur dicatat sebagai uang masuk?"*
   - Tombol **Pilih Catatan** membuka modal daftar uang masuk (bawaan disaring ke Lain-lain,
     bisa dicari) dengan centang.
   - Lalu pratinjau dampak dan konfirmasi yang menyebut isinya (P6). Contoh: *"Pindahkan
     KM-2026-0001 Rp 4.250.000 (Lain-lain, 1 Januari 2026) menjadi Sisa Kas Tahun Sebelumnya?
     Uang Masuk 2026 turun Rp 4.250.000. Sisa kas sekarang tetap Rp 12.300.000."*
   - Catatan yang sudah dipindah tampil di kartu ini dengan tombol **Batalkan Pemindahan**.

**Alur Tutup Buku:** panel geser dari kanan, tiga langkah, satu pertanyaan per layar (P3).

1. **Periksa angka:** ringkasan tahun dan hasil Pemeriksaan Kas. Bila sebelum 31 Desember,
   muncul kotak peringatan: *"Catatan bertanggal sampai 31 Desember 2026 tidak bisa ditambah
   setelah ini, kecuali buku dibuka kembali."*
2. **Hitung uang nyata (boleh dilewati):**
   - Dua input rupiah: *Uang tunai di tangan* dan *Uang di rekening* (bukan "saldo", P2).
   - Selisih langsung tampil dalam kalimat: *"Uang nyata Rp 50.000 lebih sedikit dari catatan."*
   - Bila ada selisih, tampil saran *"Catat koreksinya dulu supaya buku sesuai uang nyata"*
     dengan tautan ke form catat. Tombol **Lanjut** tetap aktif.
   - Kotak *Catatan* (opsional).
3. **Konfirmasi:** *"Tutup buku 2026 dengan sisa kas Rp 12.300.000? Sisa ini menjadi sisa kas
   awal 2027, dan catatan tahun 2026 dikunci."* Tombol **Tutup Buku**.
   - Sesudahnya: layar selesai dengan tombol **Cetak Berita Acara** dan **Kembali**.

**Buka Kembali:** dialog dengan input PIN dan kotak *Alasan* (wajib). Teksnya: *"Buka kembali
buku 2026? Catatan tahun 2026 bisa diubah lagi. Setelah selesai, tutup ulang bukunya supaya sisa
kas awal 2027 kembali resmi."*

**Kata-kata** (P2): "Tutup Buku", "Buka Kembali", "Sisa Kas Tahun Sebelumnya", "Uang nyata",
"Sementara". Jangan memakai "closing", "saldo pembuka", "opening balance", atau "rekonsiliasi".
Baris di dokumen cetak Buku Kas boleh tetap berjudul kolom "Saldo" seperti sekarang. Cetakan
dibaca pengurus, dan kolom itu sudah dikenal.

## 6. Daftar periksa antarmuka

Sebelum sebuah halaman dianggap selesai:

- [ ] Tidak ada istilah dari daftar terlarang P2.
- [ ] Semua tombol dan input ≥ 48px, aksi utama ≥ 56px.
- [ ] Terbaca di lebar 360px tanpa geser samping.
- [ ] Semua nominal memakai format rupiah penuh dan `tabular-nums`.
- [ ] Ada keadaan kosong, keadaan memuat, dan keadaan gagal — ketiganya dengan jalan keluar.
- [ ] Bisa dioperasikan penuh dengan keyboard; fokus terlihat jelas.
- [ ] Kontras teks minimal 4.5:1 di mode terang maupun gelap.
- [ ] Dialog hapus menyebutkan isi catatannya.
