import 'server-only'
import { and, asc, eq, isNull, min, sql } from 'drizzle-orm'
import { db, sqlite } from '@/server/db'
import { jenis, pengaturan, sisaAwalPindahan, transaksi, tutupBuku, tutupBukuLog, type Transaksi, type TutupBuku } from '@/server/db/schema'
import { GalatPengguna } from '@/server/galat'
import { ambilPengaturan } from '@/server/queries/pengaturan'
import { ambilTutupBuku, adaTahunDitutup, idCatatanPindahan, semuaTutupBuku, tahunTerakhirDitutup } from '@/server/queries/tutup-buku'
import { belumDihapus, dariCatatan, type BarisCatatan } from '@/server/queries/transaksi'
import { ringkasanPeriode, type RingkasanPeriode } from './laporan-rumus'
import { periksaKas } from './laporan'
import { hapusCatatan, kembalikanCatatan } from './transaksi'
import { akhirTahun, awalTahun, rentangTahunBuku, tahunDari } from '@/lib/sisa-kas'
import { formatTanggal, hariIni, type TanggalISO } from '@/lib/tanggal'

// Tutup Buku tahunan dan Sisa Kas Tahun Sebelumnya (docs/02 §5.8). Semua penulisan di sini
// berjalan dalam transaksi SQLite. Angka laporan tetap dari rumus kumulatif §6.2; angka beku
// di tabel tutup_buku hanya pembanding (penjaga ada di services/laporan.ts).

function wajibPengaturan() {
  const p = ambilPengaturan()
  if (!p) throw new GalatPengguna('Pengaturan awal belum dijalankan.')
  return p
}

/**
 * Satu-satunya tahun yang bisa ditutup sekarang (§5.8b butir 1): tahun terkecil yang belum
 * ditutup, mulai dari tahun tanggal mulai pembukuan, dan tidak melewati tahun berjalan.
 */
export function tahunBisaDitutup(hari = hariIni()): number | null {
  const p = ambilPengaturan()
  if (!p) return null
  const terakhir = tahunTerakhirDitutup()
  const calon = terakhir === null ? tahunDari(p.tanggalMulai) : terakhir + 1
  return calon <= tahunDari(hari) ? calon : null
}

/** Ringkasan satu tahun buku (rentang §5.8b) — angka yang akan dibekukan. */
export function ringkasanTahunBuku(tahun: number): RingkasanPeriode {
  const p = wajibPengaturan()
  return ringkasanPeriode(db, p.saldoAwal, rentangTahunBuku(tahun, p.tanggalMulai))
}

export type InputTutupBuku = { tahun: number; kasTunai: number | null; kasRekening: number | null; catatan: string | null }

function periksaUangNyata(n: number | null, nama: string) {
  if (n === null) return
  if (!Number.isInteger(n) || n < 0) throw new GalatPengguna(`${nama} harus bilangan bulat rupiah, tidak boleh minus.`)
}

/** Menutup buku satu tahun (§5.8b butir 2–5). */
export function tutupBukuTahun(input: InputTutupBuku, hari = hariIni()): TutupBuku {
  const p = wajibPengaturan()
  const { tahun } = input
  const ada = ambilTutupBuku(tahun)
  if (ada?.status === 'ditutup') throw new GalatPengguna(`Buku ${tahun} sudah ditutup.`)
  const bisa = tahunBisaDitutup(hari)
  if (tahun > tahunDari(hari)) throw new GalatPengguna(`Buku ${tahun} belum bisa ditutup karena tahunnya belum berjalan.`)
  if (bisa === null || tahun !== bisa) {
    if (bisa !== null && tahun > bisa) throw new GalatPengguna(`Tutup dulu buku ${bisa}. Buku ditutup berurutan, tahun demi tahun.`)
    throw new GalatPengguna(`Buku ${tahun} tidak bisa ditutup.`)
  }
  if (!periksaKas().cocok) throw new GalatPengguna('Pemeriksaan Kas belum cocok. Periksa Riwayat dulu sebelum menutup buku.')
  periksaUangNyata(input.kasTunai, 'Uang tunai')
  periksaUangNyata(input.kasRekening, 'Uang di rekening')

  const r = ringkasanPeriode(db, p.saldoAwal, rentangTahunBuku(tahun, p.tanggalMulai))
  const sekarang = Date.now()
  const nilai = {
    status: 'ditutup' as const,
    sisaAwal: r.sisaAwal,
    masuk: r.masuk,
    keluar: r.keluar,
    sisaAkhir: r.sisaAkhir,
    jumlahCatatan: r.jumlahCatatan,
    kasTunai: input.kasTunai,
    kasRekening: input.kasRekening,
    catatan: input.catatan?.trim() || null,
    ditutupPada: sekarang,
    dibukaPada: null,
    alasanBuka: null,
    diubahPada: sekarang,
  }
  const batas = akhirTahun(tahun)
  return sqlite.transaction(() => {
    const baris = ada
      ? db.update(tutupBuku).set(nilai).where(eq(tutupBuku.tahun, tahun)).returning().get()
      : db.insert(tutupBuku).values({ tahun, ...nilai }).returning().get()
    if (!p.terkunciSampai || p.terkunciSampai < batas) {
      db.update(pengaturan).set({ terkunciSampai: batas, diubahPada: sekarang }).where(eq(pengaturan.id, 1)).run()
    }
    db.insert(tutupBukuLog)
      .values({ tahun, aksi: 'tutup', data: JSON.stringify({ ...r, kasTunai: input.kasTunai, kasRekening: input.kasRekening, catatan: nilai.catatan }), dibuatPada: sekarang })
      .run()
    return baris
  })()
}

/**
 * Buka kembali (§5.8b butir 6): hanya tahun terakhir yang ditutup. PIN diperiksa di Server
 * Action (bcrypt asinkron); di sini alasan, status, dan batas kunci catatan.
 */
export function bukaKembaliBuku(input: { tahun: number; alasan: string }): TutupBuku {
  const { tahun } = input
  const alasan = input.alasan.trim()
  const terakhir = tahunTerakhirDitutup()
  if (terakhir === null || ambilTutupBuku(tahun)?.status !== 'ditutup') throw new GalatPengguna(`Buku ${tahun} tidak dalam keadaan ditutup.`)
  if (tahun !== terakhir) throw new GalatPengguna(`Buka kembali buku ${terakhir} dulu. Hanya tahun terakhir yang ditutup yang bisa dibuka kembali.`)
  if (alasan.length < 5) throw new GalatPengguna('Tuliskan alasan membuka kembali, minimal 5 huruf.', 'alasan')

  const sebelumnya = ambilTutupBuku(tahun - 1)
  const batasBaru = sebelumnya?.status === 'ditutup' ? akhirTahun(tahun - 1) : null
  const sekarang = Date.now()
  return sqlite.transaction(() => {
    const baris = db.update(tutupBuku).set({ status: 'dibuka', dibukaPada: sekarang, alasanBuka: alasan, diubahPada: sekarang }).where(eq(tutupBuku.tahun, tahun)).returning().get()
    db.update(pengaturan).set({ terkunciSampai: batasBaru, diubahPada: sekarang }).where(eq(pengaturan.id, 1)).run()
    db.insert(tutupBukuLog).values({ tahun, aksi: 'buka', data: JSON.stringify({ alasan, sisaAkhirTercatat: baris.sisaAkhir }), dibuatPada: sekarang }).run()
    return baris
  })()
}

/**
 * Kunci Catatan manual (§5.5): tidak bisa diatur atau dibuka ke tanggal sebelum 31 Desember
 * tahun terakhir yang ditutup. Membuka (null) berarti turun ke batas itu, bukan kosong.
 */
export function aturKunciCatatan(sampai: TanggalISO | null): TanggalISO | null {
  const ditutup = tahunTerakhirDitutup()
  const batas = ditutup !== null ? akhirTahun(ditutup) : null
  if (batas && sampai !== null && sampai < batas) {
    throw new GalatPengguna(`Buku ${ditutup} sudah ditutup. Untuk memperbaiki catatan tahun itu, buka kembali bukunya di halaman Tutup Buku.`, 'sampai')
  }
  const nilai = sampai ?? batas
  db.update(pengaturan).set({ terkunciSampai: nilai, diubahPada: Date.now() }).where(eq(pengaturan.id, 1)).run()
  return nilai
}

/** Sisa Kas Tahun Sebelumnya (§5.8a): hanya selama belum ada tahun ditutup; tanggal mulai ≤ catatan paling awal. */
export function simpanSisaAwal(input: { saldoAwal: number; tanggalMulai: TanggalISO }): void {
  pastikanBolehUbahSisaAwal()
  if (!Number.isInteger(input.saldoAwal)) throw new GalatPengguna('Sisa kas harus bilangan bulat rupiah.')
  const paling = db.select({ t: min(transaksi.tanggal) }).from(transaksi).where(belumDihapus()).get()?.t
  if (paling && input.tanggalMulai > paling) {
    throw new GalatPengguna(`Tanggal mulai tidak boleh sesudah catatan paling awal (${formatTanggal(paling)}).`, 'tanggalMulai')
  }
  db.update(pengaturan).set({ saldoAwal: input.saldoAwal, tanggalMulai: input.tanggalMulai, diubahPada: Date.now() }).where(eq(pengaturan.id, 1)).run()
}

// ── Pindahkan catatan ke Sisa Kas Tahun Sebelumnya (§5.8c) ───────────────────────────────

function pastikanBolehUbahSisaAwal() {
  if (adaTahunDitutup()) {
    throw new GalatPengguna(
      `Sisa kas tahun sebelumnya sudah dipakai untuk Tutup Buku ${semuaTutupBuku().find((b) => b.status === 'ditutup')?.tahun}. Buka kembali buku yang sudah ditutup, mulai dari tahun terakhir, bila memang perlu diperbaiki.`,
    )
  }
}

/** Alasan sebuah catatan tidak bisa dipindahkan, atau null bila boleh. */
function alasanTidakBisaDipindah(t: Transaksi | null): string | null {
  if (!t || t.dihapusPada) return 'Catatan tidak ditemukan. Mungkin sudah dihapus.'
  if (t.arah !== 'masuk') return `${t.noBukti} bukan uang masuk.`
  if (t.setoranId) return `${t.noBukti} bagian dari setoran kolektif, jadi tidak bisa dipindahkan.`
  if (t.otomatis) return `${t.noBukti} dibuat otomatis, jadi tidak bisa dipindahkan.`
  const anak = db.select({ id: transaksi.id }).from(transaksi).where(and(eq(transaksi.indukId, t.id), isNull(transaksi.dihapusPada))).get()
  if (anak) return `${t.noBukti} punya biaya kutip. Menghapusnya ikut mengubah sisa kas, jadi tidak bisa dipindahkan.`
  return null
}

/** Uang masuk yang boleh dipindahkan: bukan setoran, bukan otomatis, tanpa biaya kutip, belum dipindah. */
export function catatanBisaDipindah(): BarisCatatan[] {
  const pindahan = idCatatanPindahan()
  return dariCatatan()
    .where(
      and(
        belumDihapus(),
        eq(transaksi.arah, 'masuk'),
        isNull(transaksi.setoranId),
        eq(transaksi.otomatis, false),
        sql`not exists (select 1 from ${transaksi} anak where anak.induk_id = ${transaksi.id} and anak.dihapus_pada is null)`,
      ),
    )
    .orderBy(asc(transaksi.tanggal), asc(transaksi.id))
    .limit(1000)
    .all()
    .filter((b) => !pindahan.has(b.id))
}

export type BarisPindahan = { transaksiId: number; noBukti: string; tanggal: string; namaJenis: string; keterangan: string; jumlah: number; dipindahPada: number }

export function daftarPindahan(): BarisPindahan[] {
  return db
    .select({
      transaksiId: sisaAwalPindahan.transaksiId,
      noBukti: transaksi.noBukti,
      tanggal: transaksi.tanggal,
      namaJenis: jenis.nama,
      keterangan: transaksi.keterangan,
      jumlah: sisaAwalPindahan.jumlah,
      dipindahPada: sisaAwalPindahan.dipindahPada,
    })
    .from(sisaAwalPindahan)
    .innerJoin(transaksi, eq(transaksi.id, sisaAwalPindahan.transaksiId))
    .innerJoin(jenis, eq(jenis.id, transaksi.jenisId))
    .orderBy(asc(transaksi.tanggal), asc(transaksi.id))
    .all()
}

/**
 * Memindahkan catatan uang masuk menjadi Sisa Kas Tahun Sebelumnya (§5.8c butir 3). Sisa kas
 * sekarang tidak berubah: saldo awal naik Σ jumlah, catatannya dihapus lewat jalur biasa (log
 * `hapus` tertulis, Pemeriksaan Kas tetap cocok).
 */
export function pindahkanKeSisaAwal(ids: number[], opsi: { jadikanAwalTahun?: boolean } = {}): { jumlah: number; total: number } {
  pastikanBolehUbahSisaAwal()
  const p = wajibPengaturan()
  const unik = [...new Set(ids)]
  if (unik.length === 0) throw new GalatPengguna('Pilih dulu catatan yang akan dipindahkan.')
  const pindahan = idCatatanPindahan()
  const daftar = unik.map((id) => {
    const t = db.select().from(transaksi).where(eq(transaksi.id, id)).get() ?? null
    if (t && pindahan.has(t.id)) throw new GalatPengguna(`${t.noBukti} sudah dipindahkan sebelumnya.`)
    const alasan = alasanTidakBisaDipindah(t)
    if (alasan) throw new GalatPengguna(alasan)
    return t as Transaksi
  })
  const total = daftar.reduce((a, t) => a + t.jumlah, 0)
  const sekarang = Date.now()
  const tanggalMulaiBaru = opsi.jadikanAwalTahun && !p.tanggalMulai.endsWith('-01-01') ? awalTahun(tahunDari(p.tanggalMulai)) : p.tanggalMulai

  sqlite.transaction(() => {
    for (const t of daftar) {
      hapusCatatan(t.id)
      db.insert(sisaAwalPindahan).values({ transaksiId: t.id, jumlah: t.jumlah, dipindahPada: sekarang }).run()
    }
    db.update(pengaturan)
      .set({ saldoAwal: sql`${pengaturan.saldoAwal} + ${total}`, tanggalMulai: tanggalMulaiBaru, diubahPada: sekarang })
      .where(eq(pengaturan.id, 1))
      .run()
  })()
  return { jumlah: daftar.length, total }
}

/** Kebalikan pemindahan (§5.8c butir 5): saldo awal turun, catatan kembali. */
export function batalkanPemindahan(transaksiId: number): Transaksi {
  pastikanBolehUbahSisaAwal()
  const baris = db.select().from(sisaAwalPindahan).where(eq(sisaAwalPindahan.transaksiId, transaksiId)).get()
  if (!baris) throw new GalatPengguna('Catatan ini tidak sedang dipindahkan.')
  return sqlite.transaction(() => {
    // Baris pindahan dihapus lebih dulu: kembalikanCatatan menolak catatan yang masih berstatus pindahan
    db.delete(sisaAwalPindahan).where(eq(sisaAwalPindahan.id, baris.id)).run()
    const t = kembalikanCatatan(transaksiId)
    db.update(pengaturan)
      .set({ saldoAwal: sql`${pengaturan.saldoAwal} - ${baris.jumlah}`, diubahPada: Date.now() })
      .where(eq(pengaturan.id, 1))
      .run()
    return t
  })()
}
