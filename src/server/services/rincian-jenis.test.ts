import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Query cetak memakai koneksi global (STM_DATA_DIR) — pakai folder sementara.
// `server-only` menolak dimuat di luar Next; di tes diganti modul kosong.
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
req.cache[req.resolve('server-only')] = { id: 'server-only', filename: 'server-only', loaded: true, exports: {} } as NodeJS.Module
process.env.STM_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'stm-uji-rincian-'))
process.env.STM_MIGRATIONS_DIR = path.join(process.cwd(), 'drizzle')

type Modul = {
  q: typeof import('@/server/queries/transaksi')
  rumus: typeof import('./laporan-rumus')
  lib: typeof import('@/lib/rincian-jenis')
  db: typeof import('@/server/db')
  schema: typeof import('@/server/db/schema')
}
let m: Modul
const J: Record<string, number> = {}
let rahmat = 0
const RENTANG = { awal: '2026-03-01', akhir: '2026-03-31' }

before(async () => {
  const [q, rumus, lib, dbm, schema] = await Promise.all([
    import('@/server/queries/transaksi'),
    import('./laporan-rumus'),
    import('@/lib/rincian-jenis'),
    import('@/server/db'),
    import('@/server/db/schema'),
  ])
  m = { q, rumus, lib, db: dbm, schema }
  const d = m.db.db
  // Jenis sendiri dengan urutan yang jelas, terpisah dari jenis bawaan seed
  const jenis = (kode: string, nama: string, arah: 'masuk' | 'keluar', urutan: number) =>
    (J[nama] = d.insert(m.schema.jenis).values({ kode, nama, arah, urutan }).returning().get().id)
  jenis('UJ01', 'Uji Iuran', 'masuk', 1)
  jenis('UJ02', 'Uji Sumbangan', 'masuk', 2)
  jenis('UJ03', 'Uji Kosong', 'masuk', 3) // tidak pernah dipakai → tidak boleh muncul
  jenis('UJ04', 'Uji Santunan', 'keluar', 1)
  jenis('UJ05', 'Uji Konsumsi', 'keluar', 2)
  rahmat = d.insert(m.schema.anggota).values({ nama: 'Rahmat Hidayat', pengutip: true, dibuatPada: 0 }).returning().get().id

  let n = 0
  const catat = (tanggal: string, nama: string, jumlah: number, ekstra: Partial<typeof m.schema.transaksi.$inferInsert> = {}) => {
    const arah = nama === 'Uji Santunan' || nama === 'Uji Konsumsi' ? 'keluar' : 'masuk'
    n++
    d.insert(m.schema.transaksi)
      .values({ noBukti: `U-${n}`, tanggal, arah, jenisId: J[nama], keterangan: `uji ${n}`, jumlah, dibuatPada: n, diubahPada: n, ...ekstra })
      .run()
  }
  catat('2026-02-28', 'Uji Iuran', 9999) // sebelum rentang → hanya sisa awal
  catat('2026-03-01', 'Uji Iuran', 10000) // hari pertama
  catat('2026-03-15', 'Uji Iuran', 20000, { penyetorAnggotaId: rahmat, metode: 'transfer' })
  catat('2026-03-31', 'Uji Iuran', 30000) // hari terakhir
  catat('2026-03-10', 'Uji Sumbangan', 50000, { penyetorAnggotaId: rahmat })
  catat('2026-03-05', 'Uji Santunan', 40000)
  catat('2026-03-20', 'Uji Konsumsi', 7000, { metode: 'transfer' })
  catat('2026-03-21', 'Uji Konsumsi', 3000, { dihapusPada: 1 }) // terhapus → tidak ikut
  catat('2026-04-01', 'Uji Santunan', 88888) // sesudah rentang → tidak ikut
})

const rincian = (penyaring?: Parameters<typeof m.q.catatanPerJenisDalamRentang>[1], urut?: 'tanggal-asc' | 'tanggal-desc') =>
  m.lib.kelompokkanPerJenis(m.q.catatanPerJenisDalamRentang(RENTANG, penyaring, urut))

/** Subtotal tiap kelompok = rincianPerJenis (sum SQL) untuk arah & penyaring yang sama. */
function cocokDenganRincianPerJenis(penyaring?: Parameters<typeof m.q.catatanPerJenisDalamRentang>[1]) {
  const r = rincian(penyaring)
  for (const arah of ['masuk', 'keluar'] as const) {
    const acuan = m.rumus.rincianPerJenis(m.db.db, RENTANG, arah, penyaring)
    const kelompok = r[arah]
    assert.equal(kelompok.length, acuan.length, `jumlah jenis ${arah}`)
    for (const a of acuan) {
      const k = kelompok.find((x) => x.jenisId === a.jenisId)
      assert.ok(k, `jenis ${a.nama} ada`)
      assert.equal(k.total, a.total, `subtotal ${a.nama}`)
      assert.equal(k.jumlah, a.jumlah, `jumlah catatan ${a.nama}`)
    }
  }
  const ringkas = m.rumus.ringkasanPeriode(m.db.db, 0, RENTANG, penyaring)
  assert.equal(r.totalMasuk, ringkas.masuk)
  assert.equal(r.totalKeluar, ringkas.keluar)
  return r
}

test('tanpa penyaring: subtotal = rincian per jenis, total = ringkasan; batas rentang dan terhapus benar', () => {
  const r = cocokDenganRincianPerJenis()
  assert.equal(r.totalMasuk, 110000) // 10.000 + 20.000 + 30.000 + 50.000
  assert.equal(r.totalKeluar, 47000) // 40.000 + 7.000
  const iuran = r.masuk.find((k) => k.nama === 'Uji Iuran')!
  assert.deepEqual(iuran.baris.map((b) => b.tanggal), ['2026-03-01', '2026-03-15', '2026-03-31'])
})

test('urutan kelompok: uang masuk dulu, jenis menurut urutan; jenis tanpa catatan tidak muncul', () => {
  const r = rincian()
  const masukUji = r.masuk.filter((k) => k.nama.startsWith('Uji')).map((k) => k.nama)
  assert.deepEqual(masukUji, ['Uji Iuran', 'Uji Sumbangan'])
  assert.deepEqual(r.keluar.map((k) => k.nama), ['Uji Santunan', 'Uji Konsumsi'])
  assert.ok(!r.masuk.some((k) => k.nama === 'Uji Kosong'))
})

test('urutan terbaru dulu hanya membalik baris di dalam jenis, bukan urutan kelompok', () => {
  const r = rincian(undefined, 'tanggal-desc')
  assert.deepEqual(r.masuk.map((k) => k.nama), ['Uji Iuran', 'Uji Sumbangan'])
  assert.deepEqual(r.masuk[0].baris.map((b) => b.tanggal), ['2026-03-31', '2026-03-15', '2026-03-01'])
})

test('penyaring jenis, cara bayar, dan penyetor: subtotal tetap = rincian per jenis', () => {
  const satuJenis = cocokDenganRincianPerJenis({ jenisId: J['Uji Santunan'] })
  assert.deepEqual([...satuJenis.masuk, ...satuJenis.keluar].map((k) => k.nama), ['Uji Santunan'])
  const transfer = cocokDenganRincianPerJenis({ metode: 'transfer' })
  assert.equal(transfer.totalMasuk, 20000)
  assert.equal(transfer.totalKeluar, 7000)
  const lewatRahmat = cocokDenganRincianPerJenis({ penyetor: rahmat })
  assert.equal(lewatRahmat.totalMasuk, 70000)
  assert.equal(lewatRahmat.keluar.length, 0)
})
