import { formatBulan, type Periode, type Rentang } from './tanggal'

export const DOKUMEN = ['ringkas', 'buku-kas', 'rincian-jenis', 'pemeriksaan', 'tutup-buku'] as const
export type Dokumen = (typeof DOKUMEN)[number]
/** Dokumen di tombol Cetak halaman Laporan; Berita Acara Tutup Buku dicetak dari halaman Tutup Buku. */
export const DOKUMEN_LAPORAN = ['ringkas', 'buku-kas', 'rincian-jenis', 'pemeriksaan'] as const satisfies readonly Dokumen[]

export const INFO_DOKUMEN: Record<Dokumen, { judul: string; orientasi: 'potret' | 'lanskap'; keterangan: string; punyaUrutan: boolean }> = {
  ringkas: { judul: 'Laporan Ringkas Kas', orientasi: 'potret', keterangan: 'Ringkasan, rincian per jenis, tanda tangan', punyaUrutan: false },
  'buku-kas': { judul: 'Buku Kas', orientasi: 'lanskap', keterangan: 'Seluruh catatan dengan saldo berjalan', punyaUrutan: true },
  'rincian-jenis': { judul: 'Rincian Kas per Jenis', orientasi: 'potret', keterangan: 'Catatan dikelompokkan per jenis, dengan subtotal', punyaUrutan: true },
  pemeriksaan: { judul: 'Berita Acara Pemeriksaan Kas', orientasi: 'potret', keterangan: 'Hasil pemeriksaan, daftar perubahan, tanda tangan', punyaUrutan: true },
  'tutup-buku': { judul: 'Berita Acara Tutup Buku', orientasi: 'potret', keterangan: 'Angka beku satu tahun buku, uang nyata, tanda tangan', punyaUrutan: false },
}

export function apakahDokumen(s: string): s is Dokumen {
  return (DOKUMEN as readonly string[]).includes(s)
}

/** Nama berkas PDF deskriptif — hasilnya dikirim lewat WhatsApp (docs/02 §7). */
export function namaBerkasDokumen(dokumen: Dokumen, periode: Periode, rentang: Rentang): string {
  const dasar = { ringkas: 'Laporan-Ringkas', 'buku-kas': 'Buku-Kas', 'rincian-jenis': 'Rincian-Kas-per-Jenis', pemeriksaan: 'Pemeriksaan-Kas', 'tutup-buku': 'Berita-Acara-Tutup-Buku' }[dokumen]
  if (dokumen === 'tutup-buku') return `${dasar}-${rentang.akhir.slice(0, 4)}.pdf`
  const bersih = (s: string) => s.replace(/\s+/g, '-')
  let rentangTeks: string
  if (periode === 'bulanan') rentangTeks = bersih(formatBulan(rentang.awal))
  else if (periode === 'tahunan') rentangTeks = rentang.awal.slice(0, 4)
  else if (periode === 'harian') rentangTeks = rentang.awal
  else rentangTeks = `${rentang.awal}_${rentang.akhir}`
  return `${dasar}-${rentangTeks}.pdf`
}
