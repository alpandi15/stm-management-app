# Panduan Pemasangan Aplikasi Kas STM

Panduan ini untuk bendahara yang memasang Aplikasi Kas STM di komputer Windows.
Pemasangan cukup sekali. Setelah itu aplikasi berjalan tanpa internet.

## 1. Yang dibutuhkan

- Komputer atau laptop dengan **Windows 7 SP1**, Windows 8, Windows 10, atau Windows 11.
  Boleh 32-bit, boleh 64-bit.
- Ruang kosong di disk sekitar **500 MB**.
- Berkas pemasang dari pengurus, biasanya lewat flash disk.

Windows 7 harus sudah memakai **Service Pack 1 (SP1)**. Tanpa SP1, aplikasi tidak bisa
terbuka. Untuk memeriksanya, klik kanan **Computer** lalu pilih **Properties**. Tulisan
"Service Pack 1" tampil di bagian Windows edition.

## 2. Pilih berkas yang tepat

| Berkas | Kapan dipakai |
| --- | --- |
| `AplikasiKasSTM-Setup-<versi>.exe` | **Dianjurkan.** Memasang aplikasi ke komputer, lengkap dengan ikon di Desktop dan Start Menu. Memilih sendiri versi 32-bit atau 64-bit. |
| `AplikasiKasSTM-Portable-<versi>.exe` | Dijalankan langsung tanpa dipasang. Memilih sendiri versi 32-bit atau 64-bit, tapi ukurannya dua kali lipat. |
| `AplikasiKasSTM-Portable-<versi>-ia32.exe` | Dijalankan langsung tanpa dipasang. Bisa dipakai di Windows 32-bit dan 64-bit. |
| `AplikasiKasSTM-Portable-<versi>-x64.exe` | Sama, khusus Windows 64-bit. |

Bila ragu, pakai berkas **Setup**.

## 3. Memasang

Nama tombol di bawah bisa sedikit berbeda, tergantung bahasa Windows Anda. Nama dalam bahasa
Inggris ditulis miring di dalam kurung.

1. Salin berkas Setup dari flash disk ke Desktop, lalu klik dua kali berkas itu.

2. **Bila muncul layar biru "Windows melindungi PC Anda"** (Windows 10 dan 11, dalam bahasa
   Inggris *"Windows protected your PC"*):
   - Klik tulisan **Info selengkapnya** (*More info*).
   - Pastikan nama aplikasinya `AplikasiKasSTM-Setup-…`.
   - Klik tombol **Tetap jalankan** (*Run anyway*).

   Peringatan ini muncul karena aplikasi STM tidak dibeli dari penerbit besar yang
   membayar sertifikat. Peringatan ini **bukan** tanda virus. Jangan mematikan SmartScreen;
   cukup lewati untuk berkas ini saja.

3. **Bila muncul kotak "Peringatan Keamanan"** (Windows 7, dalam bahasa Inggris
   *"Open File – Security Warning"*), klik **Jalankan** (*Run*).

4. Pemasang menanyakan untuk siapa aplikasi dipasang. Pilih **Hanya untuk saya**
   (*Only for me*). Pilihan ini tidak meminta kata sandi administrator.

5. Biarkan folder pemasangan seperti yang disarankan, lalu klik **Pasang** (*Install*).

6. Tunggu sampai selesai, kurang dari satu menit. Biarkan centang untuk menjalankan aplikasi
   (*Run Aplikasi Kas STM*) tetap aktif, lalu klik **Selesai** (*Finish*).

Ikon **Aplikasi Kas STM** sekarang ada di Desktop dan di Start Menu.

## 4. Pertama kali dibuka: pengaturan awal

Saat pertama kali dibuka, aplikasi menanyakan empat hal. Isi sekali saja.

**Nama STM.** Tulis nama lengkap, misalnya *STM Setia Kawan Blok C*. Nama ini tercetak di
kepala setiap laporan.

![Pengaturan awal — nama STM](tangkapan-layar/01-setup-nama-stm.png)

**Nama Anda sebagai bendahara.** Nama ini tercetak di kolom tanda tangan laporan.

![Pengaturan awal — nama bendahara](tangkapan-layar/02-setup-bendahara.png)

**PIN enam angka.** PIN dipakai setiap kali membuka aplikasi. Anda diminta mengetiknya dua
kali. PIN seperti 111111 atau 123456 ditolak karena terlalu mudah ditebak.

![Pengaturan awal — buat PIN](tangkapan-layar/03-setup-pin.png)

**Kode pemulihan.** Aplikasi menampilkan kode sepuluh huruf dan angka.

![Pengaturan awal — kode pemulihan](tangkapan-layar/04-setup-kode-pemulihan.png)

> **Kode ini penting.** Tulis di kertas, atau klik **Cetak**, lalu simpan di tempat aman yang
> terpisah dari laptop. Bila suatu saat lupa PIN, hanya kode ini yang bisa membuka aplikasi.
> Tanpa PIN dan tanpa kode pemulihan, aplikasi tidak bisa dibuka sama sekali, dan tidak ada
> orang lain yang bisa membukanya.

Centang **Saya sudah menyimpannya**, lalu klik **Lanjut ke Beranda**.

Setelah ini, setiap kali aplikasi dibuka, Anda cukup mengetik PIN.

![Layar kunci](tangkapan-layar/05-kunci-pin.png)

## 5. Di mana data disimpan

Seluruh pembukuan tersimpan di komputer ini, di folder:

```
C:\Users\<nama pengguna Windows>\AppData\Roaming\Aplikasi Kas STM\data
```

Folder ini bisa dibuka dari aplikasi: **Pengaturan → Tentang → Buka Folder Data**.

- Setiap kali aplikasi dibuka, salinan cadangan otomatis dibuat di folder `cadangan` di
  dalamnya. Sepuluh cadangan terbaru disimpan.
- Mencopot aplikasi **tidak** menghapus folder data.
- Laptop bisa rusak atau hilang. Simpan juga salinan ke flash disk secara berkala:
  **Pengaturan → Cadangan Data → Buat Cadangan Sekarang**.

## 6. Memperbarui ke versi baru

Jalankan berkas Setup versi baru, dengan langkah yang sama seperti bagian 3. Tidak perlu
mencopot versi lama lebih dulu. Data tetap aman, dan aplikasi menyesuaikan database
dengan sendirinya saat dibuka.

Sebelum memperbarui, sebaiknya buat cadangan ke flash disk lebih dulu.

## 7. Pindah ke komputer lain

1. Di komputer lama: **Pengaturan → Cadangan Data → Buat Cadangan Sekarang**, simpan berkasnya
   ke flash disk.
2. Di komputer baru: pasang aplikasi (bagian 3), lalu jalankan pengaturan awal (bagian 4).
3. Buka **Pengaturan → Cadangan Data → Pulihkan dari Berkas…**, lalu pilih berkas di flash disk.
4. Periksa ringkasannya (jumlah catatan, rentang tanggal, sisa kas), lalu klik **Ya, Pulihkan**.

Setelah dipulihkan, PIN yang berlaku adalah PIN dari komputer lama.

## 8. Versi portable

Versi portable dijalankan dengan klik dua kali, tanpa dipasang. Datanya tetap tersimpan di
komputer yang sedang dipakai (folder di bagian 5), **bukan** di flash disk.

Bila data ingin ikut terbawa di flash disk:

1. Taruh berkas portable di sebuah folder di flash disk.
2. Di folder yang sama, buat berkas teks kosong bernama **`stm-portable.txt`**.
3. Jalankan berkas portable. Data sekarang tersimpan di folder `data` di sebelahnya.

Flash disk mudah hilang. Tetap buat cadangan ke tempat lain secara berkala.

## 9. Bila ada masalah

| Masalah | Yang bisa dicoba |
| --- | --- |
| Klik dua kali tidak terjadi apa-apa | Tunggu 10–20 detik. Pembukaan pertama di laptop lama memang lebih lambat. |
| Jendela aplikasi putih atau hitam saja | Tutup, lalu buka lagi. Bila tetap, mulai ulang komputer. |
| Windows 7 menolak membuka aplikasi | Pastikan Service Pack 1 sudah terpasang (bagian 1). |
| Lupa PIN | Di layar PIN, klik **Lupa PIN?**, lalu ketik kode pemulihan. |
| Peta anggota kosong | Peta butuh internet. Area yang pernah dibuka tetap tampil tanpa internet. |

Bila meminta bantuan pengurus, sertakan berkas `aplikasi.log` dari folder data (bagian 5).
Berkas itu mencatat apa yang terjadi saat aplikasi dibuka.
