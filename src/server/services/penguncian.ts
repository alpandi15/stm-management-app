import 'server-only'
import { GalatPengguna } from '@/server/galat'
import { ambilPengaturan } from '@/server/queries/pengaturan'
import { tahunTerakhirDitutup } from '@/server/queries/tutup-buku'
import { akhirTahun, tahunDari } from '@/lib/sisa-kas'
import { formatTanggal, type TanggalISO } from '@/lib/tanggal'

/**
 * Penguncian periode (docs/02 §5.5): bila `terkunciSampai` terisi, catatan bertanggal
 * ≤ nilai itu tidak bisa dibuat, diubah, atau dihapus. Satu tempat, dipanggil dari
 * semua jalur penulisan. Kunci Catatan dibuka sendiri di Pengaturan; tahun yang sudah
 * Tutup Buku hanya lewat Buka Kembali di halaman Tutup Buku.
 */
export function pastikanTidakTerkunci(tanggal: TanggalISO): void {
  const p = ambilPengaturan()
  const batas = p?.terkunciSampai
  if (batas && tanggal <= batas) {
    // Tahun yang sudah Tutup Buku dibuka lewat halaman Tutup Buku, bukan Kunci Catatan (docs/02 §5.5)
    const ditutup = tahunTerakhirDitutup()
    if (ditutup !== null && tanggal <= akhirTahun(ditutup)) {
      const t = tahunDari(tanggal)
      throw new GalatPengguna(`Buku ${t} sudah ditutup. Untuk memperbaiki catatan tahun itu, buka kembali bukunya di halaman Tutup Buku.`, 'tanggal')
    }
    throw new GalatPengguna(
      `Catatan sampai ${formatTanggal(batas)} sudah dikunci. Buka dulu Kunci Catatan di Pengaturan bila memang perlu diperbaiki.`,
      'tanggal',
    )
  }
}
