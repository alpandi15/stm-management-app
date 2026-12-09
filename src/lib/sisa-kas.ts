// Label dan asal sisa kas (docs/02 §5.8a, §6.2a). Fungsi murni: angka datang dari pemanggil
// (rumus laporan), di sini hanya kalimat yang menjelaskan dari mana angka itu berasal.
import { formatRupiah } from './rupiah'
import { dariISO, formatTanggal, keISO, type Rentang, type TanggalISO } from './tanggal'

export const tahunDari = (t: TanggalISO): number => Number(t.slice(0, 4))
export const awalTahun = (tahun: number): TanggalISO => `${tahun}-01-01`
export const akhirTahun = (tahun: number): TanggalISO => `${tahun}-12-31`

export function kurangiSehari(t: TanggalISO): TanggalISO {
  const d = dariISO(t)
  d.setDate(d.getDate() - 1)
  return keISO(d)
}

/** Rentang tahun buku T: 1 Januari T (atau tanggal mulai pembukuan bila lebih lambat) s/d 31 Desember T. */
export function rentangTahunBuku(tahun: number, tanggalMulai: TanggalISO): Rentang {
  const awal = awalTahun(tahun)
  return { awal: tanggalMulai > awal ? tanggalMulai : awal, akhir: akhirTahun(tahun) }
}

/** Tahun-tahun yang disentuh rentang, mulai dari tahun tanggal mulai pembukuan. */
export function tahunDalamRentang(rentang: Rentang, tanggalMulai: TanggalISO): number[] {
  const dari = Math.max(tahunDari(rentang.awal), tahunDari(tanggalMulai))
  const sampai = tahunDari(rentang.akhir)
  const hasil: number[] = []
  for (let t = dari; t <= sampai; t++) hasil.push(t)
  return hasil
}

/** Label Sisa Kas Tahun Sebelumnya tanpa "(diisi manual)" — mis. "Sisa kas tahun 2025". */
export function labelSisaManual(tanggalMulai: TanggalISO): string {
  if (tanggalMulai.endsWith('-01-01')) return `Sisa kas tahun ${tahunDari(tanggalMulai) - 1}`
  return `Sisa kas per ${formatTanggal(tanggalMulai)}, sebelum pembukuan di aplikasi`
}

export type JenisAsal = 'manual' | 'tutup-buku' | 'berjalan'

export type AsalSisaAwal = {
  jenis: JenisAsal
  /** Kalimat lengkap untuk cetakan */
  label: string
  /** Kalimat pendek untuk kartu Laporan */
  ringkas: string
  /** Rincian penjumlahan bila sisa awal jatuh di tengah tahun */
  rincian?: string
}

/**
 * Asal Sisa Kas Awal sebuah rentang (docs/02 §6.2a).
 * - `sisaAwal1Jan` = sisa kas per 1 Januari tahun `awal` (dari rumus, tanpa penyaring)
 * - `sisaAwalRentang` = sisa kas per `awal` (dari rumus)
 * - `tahunLaluDitutup` = buku tahun sebelum `awal` berstatus ditutup
 */
export function susunAsalSisaAwal(a: {
  awal: TanggalISO
  tanggalMulai: TanggalISO
  saldoAwal: number
  sisaAwal1Jan: number
  sisaAwalRentang: number
  tahunLaluDitutup: boolean
}): AsalSisaAwal {
  const manual = labelSisaManual(a.tanggalMulai)
  if (a.awal <= a.tanggalMulai) {
    return { jenis: 'manual', label: `${manual} (diisi manual)`, ringkas: `Diisi manual — ${manual.charAt(0).toLowerCase()}${manual.slice(1)}` }
  }
  const tahun = tahunDari(a.awal)
  const satuJan = awalTahun(tahun)
  const sebelumAwal = formatTanggal(kurangiSehari(a.awal))
  // 1 Januari tahun ini masih sesudah tanggal mulai → tahun lalu adalah tahun buku sendiri
  const adaTahunLalu = satuJan > a.tanggalMulai
  if (adaTahunLalu && a.tahunLaluDitutup) {
    if (a.awal === satuJan) {
      return { jenis: 'tutup-buku', label: `Sisa kas per 1 Januari ${tahun} — hasil Tutup Buku ${tahun - 1}`, ringkas: `Hasil Tutup Buku ${tahun - 1}` }
    }
    return {
      jenis: 'tutup-buku',
      label: `Sisa kas per ${formatTanggal(a.awal)}`,
      ringkas: `Tutup Buku ${tahun - 1} + catatan sampai ${sebelumAwal}`,
      rincian: `Sisa akhir ${tahun - 1} (Tutup Buku) ${formatRupiah(a.sisaAwal1Jan)} + selisih 1 Januari – ${sebelumAwal} ${formatRupiah(a.sisaAwalRentang - a.sisaAwal1Jan)}`,
    }
  }
  if (adaTahunLalu && a.awal === satuJan) {
    return {
      jenis: 'berjalan',
      label: `Sisa kas per 1 Januari ${tahun} — dihitung dari catatan, buku ${tahun - 1} belum ditutup`,
      ringkas: `Dihitung dari catatan · buku ${tahun - 1} belum ditutup`,
    }
  }
  return {
    jenis: 'berjalan',
    label: `Sisa kas per ${formatTanggal(a.awal)}`,
    ringkas: `Dihitung dari catatan sampai ${sebelumAwal}`,
    rincian: `${manual} ${formatRupiah(a.saldoAwal)} + selisih ${formatTanggal(a.tanggalMulai)} – ${sebelumAwal} ${formatRupiah(a.sisaAwalRentang - a.saldoAwal)}`,
  }
}

/** Kalimat selisih uang nyata vs sisa kas catatan (docs/01 §5.10 langkah 2, Berita Acara Tutup Buku). */
export function kalimatSelisih(nyata: number, catatan: number): string {
  if (nyata === catatan) return 'Uang nyata sama persis dengan catatan.'
  return `Uang nyata ${formatRupiah(Math.abs(nyata - catatan))} ${nyata > catatan ? 'lebih banyak' : 'lebih sedikit'} dari catatan.`
}
