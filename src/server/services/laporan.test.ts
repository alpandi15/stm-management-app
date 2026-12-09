import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Service laporan di atas database sungguhan (docs/02 §6.2, §5.7): rumus di laporan-rumus.test.ts,
// di sini angka antar-halaman dan Pemeriksaan Kas.
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
req.cache[req.resolve('server-only')] = { id: 'server-only', filename: 'server-only', loaded: true, exports: {} } as NodeJS.Module
process.env.STM_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'stm-uji-laporan-'))
process.env.STM_MIGRATIONS_DIR = path.join(process.cwd(), 'drizzle')

// Tes BERURUTAN: masing-masing melanjutkan keadaan database dari tes sebelumnya.
type Modul = {
  trx: typeof import('./transaksi')
  lap: typeof import('./laporan')
  dbm: typeof import('@/server/db')
  s: typeof import('@/server/db/schema')
  orm: typeof import('drizzle-orm')
}
let m: Modul
const id: Record<string, number> = {}

type Isi = Parameters<typeof import('./transaksi').buatCatatan>[0]
const isi = (tanggal: string, kode: string, jumlah: number, ekstra: Partial<Isi> = {}): Isi => {
  const j = m.dbm.db.select().from(m.s.jenis).where(m.orm.eq(m.s.jenis.kode, kode)).get()!
  return { tanggal, arah: j.arah, jenisId: j.id, keterangan: 'catatan uji', jumlah, metode: 'tunai', abaikanDuplikat: true, ...ekstra } as Isi
}
const catat = (kunci: string, tanggal: string, kode: string, jumlah: number, ekstra: Partial<Isi> = {}) => {
  const h = m.trx.buatCatatan(isi(tanggal, kode, jumlah, ekstra))
  assert.equal(h.perluKonfirmasi, false)
  id[kunci] = (h as { catatan: { id: number } }).catatan.id
}
const SEMUA = { awal: '2026-01-01', akhir: '2026-12-31' }

before(async () => {
  const [trx, lap, dbm, s, orm] = await Promise.all([import('./transaksi'), import('./laporan'), import('@/server/db'), import('@/server/db/schema'), import('drizzle-orm')])
  m = { trx, lap, dbm, s, orm }
  dbm.db.insert(s.pengaturan).values({ namaStm: 'STM Uji', namaBendahara: 'Uji', saldoAwal: 200_000, tanggalMulai: '2026-01-01', pinHash: 'x', pemulihanHash: 'x', dibuatPada: 0, diubahPada: 0 }).run()
  catat('iuranTunai', '2026-01-01', 'PM01', 100_000)
  catat('iuranTransfer', '2026-01-31', 'PM01', 50_000, { metode: 'transfer' })
  catat('donasi', '2026-02-01', 'PM04', 300_000, { keterangan: 'Donasi pak Lurah', namaPihak: 'Kelurahan' })
  catat('santunan', '2026-02-10', 'PK02', 120_000)
})

test('ubah, hapus, kembalikan lewat service: Pemeriksaan Kas tetap COCOK dan sama dengan sisa kas Beranda', () => {
  m.trx.ubahCatatan(id.santunan, isi('2026-02-10', 'PK02', 150_000))
  m.trx.hapusCatatan(id.iuranTransfer)
  m.trx.kembalikanCatatan(id.iuranTransfer)
  m.trx.hapusCatatan(id.donasi)

  const pk = m.lap.periksaKas()
  assert.equal(pk.cocok, true)
  assert.equal(pk.seharusnya, 200_000 + 100_000 + 50_000 - 150_000)
  assert.equal(pk.sebenarnya, pk.seharusnya)
  assert.equal(pk.jumlahLog, 8) // 4 buat + ubah + hapus + kembalikan + hapus
  assert.equal(m.lap.hitungSisaKas(), pk.seharusnya)
  assert.equal(m.lap.susunLaporan(SEMUA).ringkasan.sisaAkhir, pk.seharusnya)
  m.trx.kembalikanCatatan(id.donasi)
})

test('penyaring metode dan pencarian: masuk/keluar tersaring, Sisa Kas Awal/Akhir tetap', () => {
  const feb = { awal: '2026-02-01', akhir: '2026-02-28' }
  const tanpa = m.lap.susunLaporan(feb).ringkasan
  assert.equal(tanpa.sisaAwal, 350_000) // 200.000 + 100.000 + 50.000
  assert.equal(tanpa.sisaAkhir, 500_000) // + 300.000 − 150.000

  const transfer = m.lap.susunLaporan({ awal: '2026-01-01', akhir: '2026-01-31' }, { metode: 'transfer' }).ringkasan
  assert.equal(transfer.masuk, 50_000)
  assert.equal(transfer.jumlahCatatan, 1)
  assert.equal(transfer.sisaAkhir, 350_000)

  for (const cari of ['lurah', 'Kelurahan']) {
    const r = m.lap.susunLaporan(feb, { cari }).ringkasan
    assert.equal(r.masuk, 300_000, `cari "${cari}"`)
    assert.equal(r.keluar, 0)
    assert.equal(r.sisaAwal, tanpa.sisaAwal)
    assert.equal(r.sisaAkhir, tanpa.sisaAkhir)
  }
  // Spasi saja bukan penyaring
  assert.deepEqual(m.lap.susunLaporan(feb, { cari: '   ' }).ringkasan, tanpa)
})

test('jumlah diubah langsung di database (di luar aplikasi): Pemeriksaan Kas TIDAK COCOK', () => {
  m.dbm.sqlite.prepare('UPDATE transaksi SET jumlah = jumlah + 25000 WHERE id = ?').run(id.iuranTunai)
  const pk = m.lap.periksaKas()
  assert.equal(pk.cocok, false)
  assert.equal(pk.seharusnya - pk.sebenarnya, 25_000)
  assert.equal(m.lap.hitungSisaKas(), pk.seharusnya, 'Beranda membaca tabel; selisihnya hanya terlihat di Pemeriksaan Kas')
})

test('catatan dihapus langsung di database: Pemeriksaan Kas TIDAK COCOK', () => {
  m.dbm.sqlite.prepare('UPDATE transaksi SET jumlah = jumlah - 25000 WHERE id = ?').run(id.iuranTunai)
  assert.equal(m.lap.periksaKas().cocok, true)
  m.dbm.sqlite.prepare('DELETE FROM log WHERE transaksi_id = ?').run(id.santunan)
  m.dbm.sqlite.prepare('DELETE FROM transaksi WHERE id = ?').run(id.santunan)
  // Baris dan log-nya sama-sama hilang → tetap cocok; ini batas pemeriksaan: log harus utuh (docs/02 §5.7)
  assert.equal(m.lap.periksaKas().cocok, true)
  m.dbm.sqlite.prepare('DELETE FROM transaksi WHERE id = ?').run(id.donasi)
  assert.equal(m.lap.periksaKas().cocok, false)
})
