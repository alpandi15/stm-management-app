import React from 'react'
import type { BarisCatatan } from '@/server/queries/transaksi'
import { kalimatMeninggal } from '@/lib/catatan'
import type { Pengaturan } from '@/server/db/schema'
import type { InfoBuku } from '@/server/services/laporan'
import type { AsalSisaAwal } from '@/lib/sisa-kas'
import { tahunDari } from '@/lib/sisa-kas'
import { formatRupiah } from '@/lib/rupiah'
import { formatTanggal, formatTanggalPendek, hariLokal, type Rentang } from '@/lib/tanggal'
import { saldoBerjalan } from '@/lib/saldo-berjalan'
import { URUT_CETAK_BAWAAN, type UrutCetak } from '@/lib/urut-catatan'
import { Kop } from './Kop'
import { StatusBukuCetak } from './StatusBukuCetak'
import { TandaTangan } from './TandaTangan'

type Item =
  | { jenis: 'catatan'; b: BarisCatatan; saldo: number }
  | { jenis: 'batas'; kunci: string; teks: string; saldo: number }

/**
 * Buku Kas (lanskap): seluruh catatan dalam rentang dengan kolom saldo berjalan.
 * `baris` HARUS urut tanggal naik — saldo berjalan selalu dihitung dari yang terlama. Pada
 * urutan "terbaru dulu" baris hanya dibalik; saldo per baris tidak berubah (docs/02 §7).
 * Rentang lintas tahun mendapat baris pemisah "Sisa kas akhir T" / "Sisa kas awal T+1".
 */
export function DokumenBukuKas({
  baris: barisNaik,
  sisaAwal,
  asal,
  buku,
  rentang,
  urut = URUT_CETAK_BAWAAN,
  p,
}: {
  baris: BarisCatatan[]
  sisaAwal: number
  asal: AsalSisaAwal
  buku: InfoBuku
  rentang: Rentang
  urut?: UrutCetak
  p: Pengaturan
}) {
  const saldoNaik = saldoBerjalan(sisaAwal, barisNaik)
  const saldoAkhir = saldoNaik.length ? saldoNaik[saldoNaik.length - 1] : sisaAwal
  const statusTahun = new Map(buku.tahun.map((t) => [t.tahun, t]))

  // Susun urut naik: catatan + baris pemisah di setiap pergantian tahun buku
  const naik: Item[] = []
  let tahunJalan = tahunDari(rentang.awal)
  let saldoJalan = sisaAwal
  const sisipkanBatas = (sampai: number) => {
    for (; tahunJalan < sampai; tahunJalan++) {
      const st = statusTahun.get(tahunJalan)
      if (!st) continue // tahun sebelum pembukuan dimulai
      const keterangan = st.status === 'ditutup' && st.ditutupPada ? `Tutup Buku ${formatTanggal(hariLokal(st.ditutupPada))}` : 'belum ditutup'
      naik.push({ jenis: 'batas', kunci: `akhir-${tahunJalan}`, teks: `Sisa kas akhir ${tahunJalan} (${keterangan})`, saldo: saldoJalan })
      naik.push({ jenis: 'batas', kunci: `awal-${tahunJalan + 1}`, teks: `Sisa kas awal ${tahunJalan + 1}`, saldo: saldoJalan })
    }
  }
  barisNaik.forEach((b, i) => {
    sisipkanBatas(tahunDari(b.tanggal))
    saldoJalan = saldoNaik[i]
    naik.push({ jenis: 'catatan', b, saldo: saldoJalan })
  })
  sisipkanBatas(tahunDari(rentang.akhir))

  const item = urut === 'tanggal-desc' ? [...naik].reverse() : naik
  const totalMasuk = barisNaik.reduce((a, b) => a + (b.arah === 'masuk' ? b.jumlah : 0), 0)
  const totalKeluar = barisNaik.reduce((a, b) => a + (b.arah === 'keluar' ? b.jumlah : 0), 0)
  const setoranDari = (it: Item | undefined) => (it?.jenis === 'catatan' ? it.b.setoranId : null)
  let no = 0
  return (
    <>
      <Kop namaStm={p.namaStm} alamat={p.alamat} judul="Buku Kas" rentang={rentang} />
      <StatusBukuCetak buku={buku} />
      <table style={{ fontSize: '9.5pt' }} className="buku-kas">
        <thead>
          <tr>
            <th style={{ width: '4%' }}>No</th>
            <th className="rapat" style={{ width: '9%' }}>Tanggal</th>
            <th className="rapat" style={{ width: '11%' }}>No. Bukti</th>
            <th>Keterangan</th>
            <th style={{ width: '15%' }}>Jenis</th>
            <th className="angka" style={{ width: '11%' }}>Uang Masuk</th>
            <th className="angka" style={{ width: '11%' }}>Uang Keluar</th>
            <th className="angka" style={{ width: '12%' }}>Saldo</th>
          </tr>
        </thead>
        <tbody>
          <tr className="total">
            <td colSpan={7}>
              {asal.label}
              {asal.rincian && <div style={{ fontSize: '8.5pt', color: '#6b7280', fontWeight: 400 }}>{asal.rincian}</div>}
            </td>
            <td className="angka">{formatRupiah(sisaAwal)}</td>
          </tr>
          {item.map((it, i) => {
            if (it.jenis === 'batas') {
              return (
                <tr key={it.kunci} className="total">
                  <td colSpan={7}>{it.teks}</td>
                  <td className="angka">{formatRupiah(it.saldo)}</td>
                </tr>
              )
            }
            const b = it.b
            no++
            // Kelompok setoran kolektif: subjudul di baris pertama, subtotal setelah baris terakhir
            const awalSetoran = b.setoranId && setoranDari(item[i - 1]) !== b.setoranId
            const akhirSetoran = b.setoranId && setoranDari(item[i + 1]) !== b.setoranId
            const anggotaSetoran = b.setoranId ? barisNaik.filter((x) => x.setoranId === b.setoranId) : []
            return (
              <React.Fragment key={b.id}>
              {awalSetoran && (
                <tr style={{ background: '#eef2ff' }}>
                  <td colSpan={8} style={{ fontWeight: 600 }}>
                    Setoran {b.nomorSetoran}{b.namaPenyetor ? ` · disetor oleh ${b.namaPenyetor}` : ''} · {anggotaSetoran.length} catatan
                  </td>
                </tr>
              )}
              <tr>
                <td className="tengah">{no}</td>
                <td className="rapat">{formatTanggalPendek(b.tanggal)}</td>
                <td className="rapat">{b.noBukti}</td>
                <td>
                  {b.keterangan}
                  {b.namaPihak ? ` — ${b.namaPihak}` : ''}
                  {kalimatMeninggal(b) && <div style={{ fontSize: '8.5pt', color: '#6b7280' }}>Meninggal: {kalimatMeninggal(b)}</div>}
                  {b.namaPenyetor && <div style={{ fontSize: '8.5pt', color: '#6b7280' }}>{b.arah === 'masuk' ? 'Disetor oleh' : 'Diserahkan oleh'}: {b.namaPenyetor}</div>}
                </td>
                <td>{b.namaJenis}</td>
                <td className="angka">{b.arah === 'masuk' ? formatRupiah(b.jumlah) : ''}</td>
                <td className="angka">{b.arah === 'keluar' ? formatRupiah(b.jumlah) : ''}</td>
                <td className="angka">{formatRupiah(it.saldo)}</td>
              </tr>
              {akhirSetoran && (
                <tr style={{ background: '#f9fafb' }}>
                  <td colSpan={5} style={{ textAlign: 'right', fontStyle: 'italic' }}>Subtotal setoran {b.nomorSetoran}</td>
                  <td className="angka" style={{ fontStyle: 'italic' }}>{formatRupiah(anggotaSetoran.reduce((t, x) => t + (x.arah === 'masuk' ? x.jumlah : 0), 0))}</td>
                  <td className="angka" style={{ fontStyle: 'italic' }}>{formatRupiah(anggotaSetoran.reduce((t, x) => t + (x.arah === 'keluar' ? x.jumlah : 0), 0))}</td>
                  <td />
                </tr>
              )}
              </React.Fragment>
            )
          })}
          <tr className="total">
            <td colSpan={5}>Jumlah · {barisNaik.length} catatan</td>
            <td className="angka">{formatRupiah(totalMasuk)}</td>
            <td className="angka">{formatRupiah(totalKeluar)}</td>
            <td className="angka">{formatRupiah(saldoAkhir)}</td>
          </tr>
        </tbody>
      </table>
      <TandaTangan namaBendahara={p.namaBendahara} namaKetua={p.namaKetua} namaSekretaris={p.namaSekretaris} />
    </>
  )
}
