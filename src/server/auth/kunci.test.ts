import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Alur PIN lewat Server Action sungguhan (docs/02 §4.3, §4.5): jeda tersimpan di database, bukan
// di memori. Hanya jalur yang tidak membuat cookie yang diuji — PIN benar memanggil cookies()
// milik Next, yang tidak ada di luar permintaan HTTP.
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
req.cache[req.resolve('server-only')] = { id: 'server-only', filename: 'server-only', loaded: true, exports: {} } as NodeJS.Module
process.env.STM_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'stm-uji-kunci-'))
process.env.STM_MIGRATIONS_DIR = path.join(process.cwd(), 'drizzle')

// Tes BERURUTAN: masing-masing melanjutkan keadaan database dari tes sebelumnya.
type Modul = {
  auth: typeof import('@/server/actions/auth')
  pin: typeof import('./pin')
  dbm: typeof import('@/server/db')
  s: typeof import('@/server/db/schema')
}
let m: Modul
const PIN = '135790'
const KODE = 'ABCDE-23456'

const p = () => m.dbm.db.select().from(m.s.pengaturan).get()!
/** Memundurkan jeda yang sedang berlaku seolah waktunya sudah lewat. */
const lewatiJeda = () => m.dbm.db.update(m.s.pengaturan).set({ kunciSampai: Date.now() - 1000 }).run()
async function salahBerkali(n: number) {
  let terakhir
  for (let i = 0; i < n; i++) terakhir = await m.auth.bukaKunci('000000')
  return terakhir!
}

before(async () => {
  const [auth, pin, dbm, s] = await Promise.all([import('@/server/actions/auth'), import('./pin'), import('@/server/db'), import('@/server/db/schema')])
  m = { auth, pin, dbm, s }
  const [pinHash, pemulihanHash] = await Promise.all([pin.hashPin(PIN), pin.hashKode(KODE)])
  dbm.db.insert(s.pengaturan).values({ namaStm: 'STM Uji', namaBendahara: 'Uji', tanggalMulai: '2026-01-01', pinHash, pemulihanHash, dibuatPada: 0, diubahPada: 0 }).run()
})

test('empat PIN salah: pesan biasa, tanpa jeda, hitungan tersimpan', async () => {
  const h = await salahBerkali(4)
  assert.equal(h.ok, false)
  assert.equal(!h.ok && h.pesan, 'PIN salah. Coba lagi.')
  assert.equal(h.sisaDetik, undefined)
  assert.equal(p().gagalLogin, 4)
  assert.equal(p().kunciSampai, null)
})

test('percobaan ke-5 memasang jeda 1 menit di database; PIN benar pun ditolak selama jeda', async () => {
  const h = await salahBerkali(1)
  assert.equal(h.sisaDetik, 60)
  assert.equal(!h.ok && h.pesan, 'Terlalu banyak percobaan. Coba lagi dalam 1 menit.')
  assert.equal(p().gagalLogin, 5)
  assert.ok(p().kunciSampai! > Date.now() + 55_000)

  const benar = await m.auth.bukaKunci(PIN)
  assert.equal(benar.ok, false)
  assert.ok(benar.sisaDetik! > 55)
  assert.equal(p().gagalLogin, 5, 'percobaan selama jeda tidak dihitung')
})

test('jeda bertambah: ke-10 → 5 menit, ke-15 → 15 menit', async () => {
  lewatiJeda()
  assert.equal((await salahBerkali(4)).sisaDetik, undefined)
  const h10 = await salahBerkali(1)
  assert.equal(p().gagalLogin, 10)
  assert.equal(h10.sisaDetik, 300)

  lewatiJeda()
  const h15 = await salahBerkali(5)
  assert.equal(p().gagalLogin, 15)
  assert.equal(h15.sisaDetik, 900)
  assert.equal(!h15.ok && h15.pesan, 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.')
})

test('PIN bukan 6 angka ditolak tanpa menambah hitungan', async () => {
  lewatiJeda()
  const sebelum = p().gagalLogin
  const h = await m.auth.bukaKunci('12345')
  assert.equal(!h.ok && h.pesan, 'PIN harus 6 angka.')
  assert.equal(p().gagalLogin, sebelum)
})

test('kode pemulihan salah ikut menambah hitungan; PIN baru yang mudah ditebak ditolak', async () => {
  const sebelum = p().gagalLogin
  const salah = await m.auth.pulihkanPin({ kode: 'ZZZZZ-ZZZZZ', pinBaru: '246813' })
  assert.equal(!salah.ok && salah.pesan, 'Kode pemulihan tidak cocok. Periksa lagi huruf dan angkanya.')
  assert.equal(p().gagalLogin, sebelum + 1)

  const mudah = await m.auth.pulihkanPin({ kode: KODE, pinBaru: '123456' })
  assert.equal(mudah.ok, false)
  assert.equal(!mudah.ok && mudah.field, 'pinBaru')
})

test('kode pemulihan benar (huruf kecil, tanpa strip): PIN diganti, kode lama batal, hitungan nol', async () => {
  const h = await m.auth.pulihkanPin({ kode: 'abcde23456', pinBaru: '246813' })
  assert.equal(h.ok, true)
  const kodeBaru = h.ok ? h.data.kodePemulihan : ''
  assert.notEqual(kodeBaru, KODE)
  assert.equal(p().gagalLogin, 0)
  assert.equal(p().kunciSampai, null)
  assert.equal(await m.pin.cocokPin('246813', p().pinHash), true)
  assert.equal(await m.pin.cocokPin(PIN, p().pinHash), false)
  assert.equal(await m.pin.cocokKode(kodeBaru, p().pemulihanHash), true)

  const lama = await m.auth.pulihkanPin({ kode: KODE, pinBaru: '975310' })
  assert.equal(lama.ok, false, 'kode lama tidak bisa dipakai lagi')
})
