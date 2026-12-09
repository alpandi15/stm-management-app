import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Service memakai koneksi global (STM_DATA_DIR) — pakai folder sementara.
// `server-only` menolak dimuat di luar Next; di tes diganti modul kosong.
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
req.cache[req.resolve('server-only')] = { id: 'server-only', filename: 'server-only', loaded: true, exports: {} } as NodeJS.Module
process.env.STM_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'stm-uji-tutup-'))
process.env.STM_MIGRATIONS_DIR = path.join(process.cwd(), 'drizzle')

// Tes di berkas ini BERURUTAN: masing-masing melanjutkan keadaan database dari tes sebelumnya.
type Modul = {
  tb: typeof import('./tutup-buku')
  trx: typeof import('./transaksi')
  lap: typeof import('./laporan')
  rumus: typeof import('./laporan-rumus')
  q: typeof import('@/server/queries/tutup-buku')
  dbm: typeof import('@/server/db')
  s: typeof import('@/server/db/schema')
  orm: typeof import('drizzle-orm')
}
let m: Modul
const id: Record<string, number> = {}

const p = () => m.dbm.db.select().from(m.s.pengaturan).get()!
const galat = (fn: () => unknown, pola: RegExp) => assert.throws(fn, (e: Error) => e.name === 'GalatPengguna' && pola.test(e.message))
const catat = (kunci: string, tanggal: string, kode: string, jumlah: number) => {
  const j = m.dbm.db.select().from(m.s.jenis).where(m.orm.eq(m.s.jenis.kode, kode)).get()!
  const h = m.trx.buatCatatan({ tanggal, arah: j.arah, jenisId: j.id, keterangan: `uji ${kunci}`, jumlah, metode: 'tunai', abaikanDuplikat: true } as Parameters<typeof m.trx.buatCatatan>[0])
  assert.equal(h.perluKonfirmasi, false)
  id[kunci] = (h as { catatan: { id: number } }).catatan.id
}

before(async () => {
  const [tb, trx, lap, rumus, q, dbm, s, orm] = await Promise.all([
    import('./tutup-buku'),
    import('./transaksi'),
    import('./laporan'),
    import('./laporan-rumus'),
    import('@/server/queries/tutup-buku'),
    import('@/server/db'),
    import('@/server/db/schema'),
    import('drizzle-orm'),
  ])
  m = { tb, trx, lap, rumus, q, dbm, s, orm }
  m.dbm.db.insert(m.s.pengaturan).values({ namaStm: 'STM Uji', namaBendahara: 'Uji', saldoAwal: 1_000_000, tanggalMulai: '2024-01-10', pinHash: 'x', pemulihanHash: 'x', dibuatPada: 0, diubahPada: 0 }).run()
  catat('sisaLalu', '2024-01-10', 'PM09', 500_000) // sisa tahun lalu yang terlanjur dicatat sebagai uang masuk
  catat('iuran', '2024-06-01', 'PM01', 300_000)
  catat('akhir2024', '2024-12-31', 'PK04', 100_000)
  catat('awal2025', '2025-01-01', 'PM01', 50_000)
  catat('keluar2025', '2025-03-01', 'PK04', 20_000)
})

test('pindahkan catatan: sisa kas sekarang tetap, Uang Masuk tahun itu turun, Pemeriksaan Kas cocok', () => {
  const sisaSebelum = m.lap.hitungSisaKas()
  const masukSebelum = m.tb.ringkasanTahunBuku(2024).masuk
  galat(() => m.tb.pindahkanKeSisaAwal([id.akhir2024]), /bukan uang masuk/)
  assert.ok(m.tb.catatanBisaDipindah().some((b) => b.id === id.sisaLalu))

  const h = m.tb.pindahkanKeSisaAwal([id.sisaLalu], { jadikanAwalTahun: true })
  assert.deepEqual(h, { jumlah: 1, total: 500_000 })
  assert.equal(p().saldoAwal, 1_500_000)
  assert.equal(p().tanggalMulai, '2024-01-01') // label menjadi "Sisa kas tahun 2023"
  assert.equal(m.lap.hitungSisaKas(), sisaSebelum)
  assert.equal(m.tb.ringkasanTahunBuku(2024).masuk, masukSebelum - 500_000)
  assert.equal(m.lap.periksaKas().cocok, true)
  assert.ok(!m.tb.catatanBisaDipindah().some((b) => b.id === id.sisaLalu))
  galat(() => m.trx.kembalikanCatatan(id.sisaLalu), /Sisa Kas Tahun Sebelumnya/)
  galat(() => m.tb.pindahkanKeSisaAwal([id.sisaLalu]), /Catatan tidak ditemukan|sudah dipindahkan/)
})

test('batalkan pemindahan mengembalikan semuanya; pindah ulang', () => {
  const sisa = m.lap.hitungSisaKas()
  m.tb.batalkanPemindahan(id.sisaLalu)
  assert.equal(p().saldoAwal, 1_000_000)
  assert.equal(m.lap.hitungSisaKas(), sisa)
  assert.equal(m.dbm.db.select().from(m.s.transaksi).where(m.orm.eq(m.s.transaksi.id, id.sisaLalu)).get()!.dihapusPada, null)
  assert.equal(m.lap.periksaKas().cocok, true)
  m.tb.pindahkanKeSisaAwal([id.sisaLalu])
  assert.equal(p().saldoAwal, 1_500_000)
  assert.equal(m.tb.daftarPindahan().length, 1)
})

test('menutup berurutan; Pemeriksaan Kas tidak cocok ditolak; tahun belum berjalan ditolak', () => {
  assert.equal(m.tb.tahunBisaDitutup('2026-06-01'), 2024)
  galat(() => m.tb.tutupBukuTahun({ tahun: 2025, kasTunai: null, kasRekening: null, catatan: null }), /Tutup dulu buku 2024/)
  galat(() => m.tb.tutupBukuTahun({ tahun: 2027, kasTunai: null, kasRekening: null, catatan: null }, '2026-06-01'), /belum berjalan/)
  // Baris yang masuk di luar jalur aplikasi (tanpa log) membuat Pemeriksaan Kas tidak cocok
  const pm01 = m.dbm.db.select().from(m.s.jenis).where(m.orm.eq(m.s.jenis.kode, 'PM01')).get()!
  const liar = m.dbm.db.insert(m.s.transaksi).values({ noBukti: 'LIAR', tanggal: '2024-05-05', arah: 'masuk', jenisId: pm01.id, keterangan: 'liar', jumlah: 1, dibuatPada: 0, diubahPada: 0 }).returning().get()
  galat(() => m.tb.tutupBukuTahun({ tahun: 2024, kasTunai: null, kasRekening: null, catatan: null }), /Pemeriksaan Kas belum cocok/)
  m.dbm.db.delete(m.s.transaksi).where(m.orm.eq(m.s.transaksi.id, liar.id)).run()
  galat(() => m.tb.tutupBukuTahun({ tahun: 2024, kasTunai: -5, kasRekening: null, catatan: null }), /tidak boleh minus/)
})

test('tutup 2024: angka beku = ringkasan tahun, sisa akhir = sisa awal 1 Januari 2025, catatan 31 Des terkunci', () => {
  const r = m.tb.ringkasanTahunBuku(2024)
  const b = m.tb.tutupBukuTahun({ tahun: 2024, kasTunai: 1_600_000, kasRekening: null, catatan: '  rapat akhir tahun ' })
  assert.equal(b.status, 'ditutup')
  assert.deepEqual([b.sisaAwal, b.masuk, b.keluar, b.sisaAkhir, b.jumlahCatatan], [r.sisaAwal, r.masuk, r.keluar, r.sisaAkhir, r.jumlahCatatan])
  assert.deepEqual([b.sisaAwal, b.masuk, b.keluar, b.sisaAkhir], [1_500_000, 300_000, 100_000, 1_700_000])
  assert.equal(b.catatan, 'rapat akhir tahun')
  assert.equal(b.kasTunai, 1_600_000)
  assert.equal(m.tb.ringkasanTahunBuku(2025).sisaAwal, b.sisaAkhir)
  assert.equal(p().terkunciSampai, '2024-12-31')
  assert.equal(m.q.logTutupBuku()[0].aksi, 'tutup')
  galat(() => catat('telat', '2024-12-31', 'PK04', 1), /Buku 2024 sudah ditutup.*Tutup Buku/)
  catat('awal2025b', '2025-01-01', 'PK04', 1_000) // 1 Januari tahun berikutnya diterima
  galat(() => m.tb.tutupBukuTahun({ tahun: 2024, kasTunai: null, kasRekening: null, catatan: null }), /sudah ditutup/)
})

test('asal sisa kas awal setelah Tutup Buku, dan status buku per rentang', () => {
  const a = m.lap.asalSisaAwal('2025-01-01')
  assert.equal(a.jenis, 'tutup-buku')
  assert.equal(a.label, 'Sisa kas per 1 Januari 2025 — hasil Tutup Buku 2024')
  const info = m.lap.infoBuku({ awal: '2024-12-01', akhir: '2025-01-31' })
  assert.deepEqual(info.tahun.map((t) => [t.tahun, t.status]), [[2024, 'ditutup'], [2025, 'belum']])
  assert.deepEqual(info.sementara, [2025])
  assert.equal(m.lap.periksaKas().labelSaldoAwal, 'Sisa kas tahun 2023 (diisi manual)')
})

test('Sisa Kas Tahun Sebelumnya, pemindahan, dan Kunci Catatan tunduk pada Tutup Buku', () => {
  galat(() => m.tb.simpanSisaAwal({ saldoAwal: 2_000_000, tanggalMulai: '2024-01-01' }), /sudah dipakai untuk Tutup Buku/)
  galat(() => m.tb.pindahkanKeSisaAwal([id.iuran]), /sudah dipakai untuk Tutup Buku/)
  galat(() => m.tb.batalkanPemindahan(id.sisaLalu), /sudah dipakai untuk Tutup Buku/)
  galat(() => m.tb.aturKunciCatatan('2024-06-30'), /Buku 2024 sudah ditutup/)
  assert.equal(m.tb.aturKunciCatatan('2025-02-28'), '2025-02-28')
  galat(() => catat('kunci', '2025-02-01', 'PK04', 1), /dikunci.*Kunci Catatan/)
  assert.equal(m.tb.aturKunciCatatan(null), '2024-12-31') // membuka berarti turun ke batas Tutup Buku
  assert.equal(p().terkunciSampai, '2024-12-31')
})

test('penjaga mendeteksi angka tahun ditutup yang berubah di luar aplikasi', () => {
  assert.deepEqual(m.lap.periksaTutupBuku(), [])
  const t = m.s.transaksi
  m.dbm.db.update(t).set({ jumlah: 999_000 }).where(m.orm.eq(t.id, id.iuran)).run()
  const w = m.lap.periksaTutupBuku()
  assert.equal(w.length, 1)
  assert.equal(w[0].tahun, 2024)
  assert.equal(w[0].tercatat, 1_700_000)
  assert.equal(w[0].sekarang, 2_399_000)
  assert.match(w[0].kalimat, /buka kembali dan tutup ulang buku 2024/)
  m.dbm.db.update(t).set({ jumlah: 300_000 }).where(m.orm.eq(t.id, id.iuran)).run()
  assert.deepEqual(m.lap.periksaTutupBuku(), [])
})

test('buka kembali hanya tahun terakhir, wajib alasan; kunci turun ke 31 Des tahun sebelumnya; tutup ulang', () => {
  m.tb.tutupBukuTahun({ tahun: 2025, kasTunai: null, kasRekening: null, catatan: null })
  assert.equal(p().terkunciSampai, '2025-12-31')
  galat(() => m.tb.bukaKembaliBuku({ tahun: 2024, alasan: 'salah catat iuran' }), /Buka kembali buku 2025 dulu/)
  galat(() => m.tb.bukaKembaliBuku({ tahun: 2025, alasan: ' ab ' }), /minimal 5 huruf/)
  const b = m.tb.bukaKembaliBuku({ tahun: 2025, alasan: 'koreksi konsumsi' })
  assert.equal(b.status, 'dibuka')
  assert.equal(b.alasanBuka, 'koreksi konsumsi')
  assert.equal(p().terkunciSampai, '2024-12-31')
  assert.equal(m.tb.tahunBisaDitutup('2026-06-01'), 2025)
  catat('koreksi', '2025-03-02', 'PK04', 5_000) // tahun yang dibuka bisa dicatat lagi
  const ulang = m.tb.tutupBukuTahun({ tahun: 2025, kasTunai: null, kasRekening: null, catatan: null })
  assert.equal(ulang.status, 'ditutup')
  assert.equal(ulang.dibukaPada, null)
  assert.equal(ulang.sisaAkhir, 1_700_000 + 50_000 - 20_000 - 1_000 - 5_000)
  assert.deepEqual(m.q.logTutupBuku().slice(0, 3).map((e) => `${e.aksi} ${e.tahun}`), ['tutup 2025', 'buka 2025', 'tutup 2025'])
  // Buka kembali 2025 lalu 2024: kunci kosong karena tidak ada tahun ditutup sebelumnya
  m.tb.bukaKembaliBuku({ tahun: 2025, alasan: 'uji berurutan' })
  m.tb.bukaKembaliBuku({ tahun: 2024, alasan: 'uji berurutan' })
  assert.equal(p().terkunciSampai, null)
  assert.equal(m.q.adaTahunDitutup(), false)
  m.tb.simpanSisaAwal({ saldoAwal: 1_500_000, tanggalMulai: '2024-01-01' }) // kini boleh lagi
  galat(() => m.tb.simpanSisaAwal({ saldoAwal: 1_500_000, tanggalMulai: '2024-07-01' }), /catatan paling awal/)
})
