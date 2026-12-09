import 'server-only'
import { and, eq, isNull, sql, sum } from 'drizzle-orm'
import { db } from '@/server/db'
import { transaksi } from '@/server/db/schema'
import { ambilPengaturan } from '@/server/queries/pengaturan'
import { semuaLogUrut } from '@/server/queries/riwayat'
import { formatRupiah } from '@/lib/rupiah'
import { deretLaporan, grafikBulanan, rekapPenyetor, rincianPerJenis, ringkasanPeriode, totalDalamRentang, totalSebelum, type PenyaringLaporan, type RekapPenyetor, type RincianJenis, type RingkasanPeriode, type TitikLaporan } from './laporan-rumus'
import { semuaTutupBuku } from '@/server/queries/tutup-buku'
import { rentangBulanIni, rentangBulanLalu, type Rentang, type TanggalISO } from '@/lib/tanggal'
import { awalTahun, labelSisaManual, rentangTahunBuku, susunAsalSisaAwal, tahunDalamRentang, tahunDari, type AsalSisaAwal } from '@/lib/sisa-kas'

// Satu-satunya tempat rumus keuangan hidup (docs/02 §6). Beranda, Laporan, Catatan Kas,
// dan dokumen cetak semuanya memanggil fungsi di sini. Semua penjumlahan lewat agregat SQL.
// Rumusnya sendiri ada di laporan-rumus.ts (murni, diuji); berkas ini mengikatnya ke
// database sungguhan dan pengaturan (saldo awal).

/** Σ jumlah per arah untuk catatan yang belum dihapus, opsional dibatasi tanggal < batas. */
function totalArah(arah: 'masuk' | 'keluar', sebelumTanggal?: string): number {
  const r = db
    .select({ total: sum(transaksi.jumlah) })
    .from(transaksi)
    .where(
      and(
        eq(transaksi.arah, arah),
        isNull(transaksi.dihapusPada),
        sebelumTanggal ? sql`${transaksi.tanggal} < ${sebelumTanggal}` : undefined,
      ),
    )
    .get()
  return Number(r?.total ?? 0)
}

/** Sisa uang kas saat ini = saldo awal + Σ masuk − Σ keluar (semua catatan belum dihapus). */
export function hitungSisaKas(): number {
  const saldoAwal = ambilPengaturan()?.saldoAwal ?? 0
  return saldoAwal + totalArah('masuk') - totalArah('keluar')
}

export type PemeriksaanKas = {
  saldoAwal: number
  /** Asal saldo awal, mis. "Sisa kas tahun 2025 (diisi manual)" (docs/02 §5.8a) */
  labelSaldoAwal: string
  masuk: number
  keluar: number
  /** Saldo awal + masuk − keluar dari tabel transaksi */
  seharusnya: number
  /** Hasil pemutaran ulang seluruh log — jalur hitung yang terpisah */
  sebenarnya: number
  cocok: boolean
  jumlahLog: number
}

/**
 * Pemeriksaan Kas (docs/01 §5.7): rumus dari tabel transaksi dibandingkan dengan pemutaran
 * ulang log (buat +, hapus −, kembalikan +, ubah selisih). Keduanya seharusnya sama persis;
 * bila tidak, ada baris yang berubah di luar jalur aplikasi atau log yang hilang.
 */
export function periksaKas(): PemeriksaanKas {
  const saldoAwal = ambilPengaturan()?.saldoAwal ?? 0
  const masuk = totalArah('masuk')
  const keluar = totalArah('keluar')
  const seharusnya = saldoAwal + masuk - keluar

  const nilai = (t: { arah: string; jumlah: number } | null) => (t ? (t.arah === 'masuk' ? t.jumlah : -t.jumlah) : 0)
  let saldoLog = saldoAwal
  const entri = semuaLogUrut()
  for (const e of entri) {
    switch (e.aksi) {
      case 'buat':
      case 'kembalikan':
        saldoLog += nilai(e.baru)
        break
      case 'hapus':
        saldoLog -= nilai(e.lama)
        break
      case 'ubah':
        saldoLog += nilai(e.baru) - nilai(e.lama)
        break
    }
  }

  const tanggalMulai = ambilPengaturan()?.tanggalMulai
  const labelSaldoAwal = tanggalMulai ? `${labelSisaManual(tanggalMulai)} (diisi manual)` : 'Saldo awal'
  return { saldoAwal, labelSaldoAwal, masuk, keluar, seharusnya, sebenarnya: saldoLog, cocok: seharusnya === saldoLog, jumlahLog: entri.length }
}

export type Laporan = {
  rentang: Rentang
  ringkasan: RingkasanPeriode
  /** Dari mana Sisa Kas Awal berasal (docs/02 §6.2a) */
  asal: AsalSisaAwal
  /** Status tahun buku yang disentuh rentang, tanda Sementara, dan peringatan penjaga */
  buku: InfoBuku
  rincianMasuk: RincianJenis[]
  rincianKeluar: RincianJenis[]
  rekapPenyetor: RekapPenyetor[]
  /** Masuk & keluar per hari/bulan dalam rentang — untuk grafik di layar dan di cetakan */
  deret: TitikLaporan[]
}

/** Laporan satu rentang (docs/02 §6): dipakai halaman Laporan dan dokumen cetak. */
export function susunLaporan(rentang: Rentang, penyaring?: PenyaringLaporan): Laporan {
  const saldoAwal = ambilPengaturan()?.saldoAwal ?? 0
  return {
    rentang,
    ringkasan: ringkasanPeriode(db, saldoAwal, rentang, penyaring),
    asal: asalSisaAwal(rentang.awal),
    buku: infoBuku(rentang),
    rincianMasuk: rincianPerJenis(db, rentang, 'masuk', penyaring),
    rincianKeluar: rincianPerJenis(db, rentang, 'keluar', penyaring),
    rekapPenyetor: rekapPenyetor(db, rentang, penyaring),
    deret: deretLaporan(db, rentang, penyaring),
  }
}

export type DataBeranda = {
  sisaKas: number
  bulanIni: { masuk: number; keluar: number }
  bulanLalu: { masuk: number; keluar: number }
  grafik: ReturnType<typeof grafikBulanan>
  tahun: number
}

/** Angka Beranda — memakai rumus yang sama dengan Laporan, bukan query sendiri. */
export function dataBeranda(): DataBeranda {
  const tahun = new Date().getFullYear()
  return {
    sisaKas: hitungSisaKas(),
    bulanIni: totalDalamRentang(db, rentangBulanIni()),
    bulanLalu: totalDalamRentang(db, rentangBulanLalu()),
    grafik: grafikBulanan(db, tahun),
    tahun,
  }
}

// ── Tutup Buku (docs/02 §5.8) ────────────────────────────────────────────────────────────

export type PeringatanBuku = { tahun: number; tercatat: number; sekarang: number; kalimat: string }
export type StatusTahun = { tahun: number; status: 'ditutup' | 'dibuka' | 'belum'; ditutupPada: number | null }
export type InfoBuku = { tahun: StatusTahun[]; sementara: number[]; berubah: PeringatanBuku[] }

/**
 * Penjaga (docs/02 §5.8b butir 8): hitung ulang setiap tahun yang ditutup dan bandingkan
 * dengan angka beku. Laporan tetap memakai angka hitungan; ini hanya peringatan.
 */
export function periksaTutupBuku(): PeringatanBuku[] {
  const p = ambilPengaturan()
  if (!p) return []
  return semuaTutupBuku()
    .filter((b) => b.status === 'ditutup')
    .flatMap((b) => {
      const r = ringkasanPeriode(db, p.saldoAwal, rentangTahunBuku(b.tahun, p.tanggalMulai))
      const sama = r.sisaAwal === b.sisaAwal && r.masuk === b.masuk && r.keluar === b.keluar && r.sisaAkhir === b.sisaAkhir
      if (sama) return []
      return [
        {
          tahun: b.tahun,
          tercatat: b.sisaAkhir,
          sekarang: r.sisaAkhir,
          kalimat: `Angka tahun ${b.tahun} berubah setelah Tutup Buku (sisa akhir tercatat ${formatRupiah(b.sisaAkhir)}, sekarang ${formatRupiah(r.sisaAkhir)}). Periksa Riwayat, lalu buka kembali dan tutup ulang buku ${b.tahun}.`,
        },
      ]
    })
}

/** Status setiap tahun buku yang disentuh rentang — untuk tanda Sementara dan baris Status buku. */
export function infoBuku(rentang: Rentang): InfoBuku {
  const p = ambilPengaturan()
  if (!p) return { tahun: [], sementara: [], berubah: [] }
  const peta = new Map(semuaTutupBuku().map((b) => [b.tahun, b]))
  const tahun: StatusTahun[] = tahunDalamRentang(rentang, p.tanggalMulai).map((t) => {
    const b = peta.get(t)
    return { tahun: t, status: b ? b.status : 'belum', ditutupPada: b?.status === 'ditutup' ? b.ditutupPada : null }
  })
  const dalam = new Set(tahun.map((t) => t.tahun))
  return {
    tahun,
    sementara: tahun.filter((t) => t.status !== 'ditutup').map((t) => t.tahun),
    berubah: periksaTutupBuku().filter((w) => dalam.has(w.tahun)),
  }
}

/** Sisa kas per suatu tanggal (sebelum tanggal itu), tanpa penyaring — sama dengan rumus §6.2. */
function sisaKasPer(saldoAwal: number, tanggal: TanggalISO): number {
  const t = totalSebelum(db, tanggal)
  return saldoAwal + t.masuk - t.keluar
}

/** Asal Sisa Kas Awal untuk rentang yang dimulai `awal` (docs/02 §6.2a). */
export function asalSisaAwal(awal: TanggalISO): AsalSisaAwal {
  const p = ambilPengaturan()
  if (!p) return { jenis: 'manual', label: 'Sisa kas awal', ringkas: '' }
  const tahun = tahunDari(awal)
  const tahunLalu = semuaTutupBuku().find((b) => b.tahun === tahun - 1)
  return susunAsalSisaAwal({
    awal,
    tanggalMulai: p.tanggalMulai,
    saldoAwal: p.saldoAwal,
    sisaAwal1Jan: sisaKasPer(p.saldoAwal, awalTahun(tahun)),
    sisaAwalRentang: sisaKasPer(p.saldoAwal, awal),
    tahunLaluDitutup: tahunLalu?.status === 'ditutup',
  })
}
