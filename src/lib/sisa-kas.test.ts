import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labelSisaManual, rentangTahunBuku, susunAsalSisaAwal, tahunDalamRentang } from './sisa-kas'

test('label sisa kas tahun sebelumnya: 1 Januari → "tahun Y−1", selain itu "per tanggal"', () => {
  assert.equal(labelSisaManual('2026-01-01'), 'Sisa kas tahun 2025')
  assert.equal(labelSisaManual('2026-09-15'), 'Sisa kas per 15 September 2026, sebelum pembukuan di aplikasi')
})

test('rentang tahun buku: tahun pertama mulai dari tanggal mulai pembukuan', () => {
  assert.deepEqual(rentangTahunBuku(2026, '2026-09-15'), { awal: '2026-09-15', akhir: '2026-12-31' })
  assert.deepEqual(rentangTahunBuku(2027, '2026-09-15'), { awal: '2027-01-01', akhir: '2027-12-31' })
  assert.deepEqual(tahunDalamRentang({ awal: '2025-12-29', akhir: '2027-01-04' }, '2026-09-15'), [2026, 2027])
})

const dasar = { tanggalMulai: '2026-01-01', saldoAwal: 4_250_000, sisaAwal1Jan: 12_300_000 }

test('asal: rentang di awal pembukuan → diisi manual', () => {
  const a = susunAsalSisaAwal({ ...dasar, awal: '2026-01-01', sisaAwal1Jan: 4_250_000, sisaAwalRentang: 4_250_000, tahunLaluDitutup: false })
  assert.equal(a.jenis, 'manual')
  assert.equal(a.label, 'Sisa kas tahun 2025 (diisi manual)')
  assert.equal(a.ringkas, 'Diisi manual — sisa kas tahun 2025')
})

test('asal: 1 Januari setelah tahun lalu ditutup → hasil Tutup Buku', () => {
  const a = susunAsalSisaAwal({ ...dasar, awal: '2027-01-01', sisaAwalRentang: 12_300_000, tahunLaluDitutup: true })
  assert.equal(a.jenis, 'tutup-buku')
  assert.equal(a.label, 'Sisa kas per 1 Januari 2027 — hasil Tutup Buku 2026')
  assert.equal(a.rincian, undefined)
})

test('asal: tengah tahun setelah Tutup Buku → rincian sisa akhir + selisih (boleh minus)', () => {
  const a = susunAsalSisaAwal({ ...dasar, awal: '2027-03-01', sisaAwalRentang: 12_000_000, tahunLaluDitutup: true })
  assert.equal(a.label, 'Sisa kas per 1 Maret 2027')
  assert.equal(a.rincian, 'Sisa akhir 2026 (Tutup Buku) Rp 12.300.000 + selisih 1 Januari – 28 Februari 2027 -Rp 300.000')
})

test('asal: 1 Januari tetapi tahun lalu belum ditutup → dihitung dari catatan', () => {
  const a = susunAsalSisaAwal({ ...dasar, awal: '2027-01-01', sisaAwalRentang: 12_300_000, tahunLaluDitutup: false })
  assert.equal(a.jenis, 'berjalan')
  assert.equal(a.label, 'Sisa kas per 1 Januari 2027 — dihitung dari catatan, buku 2026 belum ditutup')
})

test('asal: tengah tahun pertama → sisa manual + selisih sejak tanggal mulai', () => {
  const a = susunAsalSisaAwal({ ...dasar, awal: '2026-02-01', sisaAwal1Jan: 4_250_000, sisaAwalRentang: 5_000_000, tahunLaluDitutup: false })
  assert.equal(a.jenis, 'berjalan')
  assert.equal(a.rincian, 'Sisa kas tahun 2025 Rp 4.250.000 + selisih 1 Januari 2026 – 31 Januari 2026 Rp 750.000')
})

test('asal: tahun pertama mulai tengah tahun, 1 Januari tahun itu sebelum tanggal mulai → bukan "tahun lalu"', () => {
  const a = susunAsalSisaAwal({ tanggalMulai: '2026-09-15', saldoAwal: 100, sisaAwal1Jan: 100, awal: '2026-10-01', sisaAwalRentang: 150, tahunLaluDitutup: true })
  assert.equal(a.jenis, 'berjalan')
  assert.match(a.rincian ?? '', /^Sisa kas per 15 September 2026, sebelum pembukuan di aplikasi Rp 100 \+ selisih 15 September 2026 – 30 September 2026 Rp 50$/)
})
