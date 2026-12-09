import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apakahISO, formatTanggal, kalimatRentang, rentangPeriode, umurTahun } from './tanggal'

test('rentang harian sama dengan acuan', () => {
  assert.deepEqual(rentangPeriode('harian', '2026-01-20'), { awal: '2026-01-20', akhir: '2026-01-20' })
})

test('rentang mingguan dimulai Senin dan melintasi pergantian tahun', () => {
  // 1 Januari 2026 jatuh pada hari Kamis
  assert.deepEqual(rentangPeriode('mingguan', '2026-01-01'), { awal: '2025-12-29', akhir: '2026-01-04' })
  // Senin tetap di minggunya sendiri
  assert.deepEqual(rentangPeriode('mingguan', '2026-01-05'), { awal: '2026-01-05', akhir: '2026-01-11' })
  // Minggu (hari terakhir) tidak lompat ke minggu berikutnya
  assert.deepEqual(rentangPeriode('mingguan', '2026-01-11'), { awal: '2026-01-05', akhir: '2026-01-11' })
})

test('rentang bulanan termasuk tahun kabisat', () => {
  assert.deepEqual(rentangPeriode('bulanan', '2026-02-10'), { awal: '2026-02-01', akhir: '2026-02-28' })
  assert.deepEqual(rentangPeriode('bulanan', '2028-02-10'), { awal: '2028-02-01', akhir: '2028-02-29' })
})

test('rentang tahunan', () => {
  assert.deepEqual(rentangPeriode('tahunan', '2026-07-15'), { awal: '2026-01-01', akhir: '2026-12-31' })
})

test('format tanggal berbahasa Indonesia', () => {
  assert.equal(formatTanggal('2026-01-20'), '20 Januari 2026')
  assert.equal(kalimatRentang({ awal: '2026-01-01', akhir: '2026-01-31' }), '1 Januari 2026 sampai 31 Januari 2026')
  assert.equal(kalimatRentang({ awal: '2026-01-01', akhir: '2026-01-01' }), '1 Januari 2026')
})

test('apakahISO menolak tanggal yang tidak ada', () => {
  assert.equal(apakahISO('2026-02-30'), false)
  assert.equal(apakahISO('2026-1-5'), false)
  assert.equal(apakahISO('2026-01-05'), true)
})

test('periode: tambah bulan melintasi tahun, periodeUntuk memakai nilai eksplisit', async () => {
  const { tambahBulan, periodeUntuk, formatPeriode } = await import('./tanggal')
  assert.equal(tambahBulan('2026-11', 2), '2027-01')
  assert.equal(tambahBulan('2026-01', -1), '2025-12')
  assert.equal(periodeUntuk('bulanan', '2026-09-18'), '2026-09')
  assert.equal(periodeUntuk('bulanan', '2026-09-18', '2026-10'), '2026-10')
  assert.equal(periodeUntuk('tahunan', '2026-09-18'), '2026')
  assert.equal(periodeUntuk('tahunan', '2026-09-18', '2027'), '2027')
  assert.equal(periodeUntuk('sekali', '2026-09-18', '2026-10'), null)
  assert.equal(formatPeriode('2026-10'), 'Oktober 2026')
  assert.equal(formatPeriode('2026'), '2026')
})

test('umurTahun menghitung tahun penuh, belum ulang tahun dikurangi satu', () => {
  assert.equal(umurTahun('1984-05-20', '2026-09-19'), 42)
  assert.equal(umurTahun('1984-12-25', '2026-09-19'), 41)
  assert.equal(umurTahun('2026-09-19', '2026-09-19'), 0)
  assert.equal(umurTahun(null), null)
  assert.equal(umurTahun('bukan-tanggal'), null)
})

test('rentang mingguan melintasi pergantian bulan', () => {
  // 1 Maret 2026 jatuh pada hari Minggu → masih minggu yang dimulai Senin 23 Februari
  assert.deepEqual(rentangPeriode('mingguan', '2026-03-01'), { awal: '2026-02-23', akhir: '2026-03-01' })
  // 30 Juni 2026 hari Selasa → minggu 29 Juni – 5 Juli
  assert.deepEqual(rentangPeriode('mingguan', '2026-06-30'), { awal: '2026-06-29', akhir: '2026-07-05' })
  // Minggu kabisat: 29 Februari 2028 hari Selasa
  assert.deepEqual(rentangPeriode('mingguan', '2028-02-29'), { awal: '2028-02-28', akhir: '2028-03-05' })
})
