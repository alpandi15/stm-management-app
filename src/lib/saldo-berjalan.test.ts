import { test } from 'node:test'
import assert from 'node:assert/strict'
import { saldoBerjalan } from './saldo-berjalan'

test('saldo berjalan dari sisa kas awal; membalik hasil = saldo per baris pada urutan terbaru dulu', () => {
  const baris = [
    { arah: 'masuk' as const, jumlah: 1000 },
    { arah: 'keluar' as const, jumlah: 300 },
    { arah: 'masuk' as const, jumlah: 50 },
  ]
  const naik = saldoBerjalan(500, baris)
  assert.deepEqual(naik, [1500, 1200, 1250])
  // Urutan terbaru dulu: baris & saldo dibalik bersama — tiap baris tetap membawa saldonya sendiri
  assert.deepEqual([...naik].reverse(), [1250, 1200, 1500])
  assert.deepEqual(saldoBerjalan(-200, []), [])
})
