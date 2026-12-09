import type { BarisCatatan } from '@/server/queries/transaksi'
import type { RingkasanPeriode } from '@/server/services/laporan-rumus'
import type { Pengaturan } from '@/server/db/schema'
import type { KelompokJenis, RincianKelompok } from '@/lib/rincian-jenis'
import { kalimatMeninggal } from '@/lib/catatan'
import { formatRupiah } from '@/lib/rupiah'
import { formatTanggalPendek, type Rentang } from '@/lib/tanggal'
import type { InfoBuku } from '@/server/services/laporan'
import type { AsalSisaAwal } from '@/lib/sisa-kas'
import { Kop } from './Kop'
import { LabelSisaAwal, StatusBukuCetak } from './StatusBukuCetak'
import { TandaTangan } from './TandaTangan'

const kecil = { fontSize: '8.5pt', color: '#6b7280' } as const
const judulBagian = { fontSize: '12pt', margin: '14pt 0 6pt' } as const

/**
 * Rincian Kas per Jenis (potret, docs/02 §7): catatan dikelompokkan per jenis — uang masuk
 * dulu, lalu uang keluar — dengan subtotal per jenis, rekap, dan ringkasan sisa kas.
 * Mengikuti penyaring Laporan; Sisa Kas Awal/Akhir tetap posisi kas sebenarnya.
 */
export function DokumenRincianJenis({
  rincian,
  ringkasan,
  asal,
  buku,
  rentang,
  keteranganPenyaring,
  p,
}: {
  rincian: RincianKelompok<BarisCatatan>
  ringkasan: RingkasanPeriode
  asal: AsalSisaAwal
  buku: InfoBuku
  rentang: Rentang
  /** Kalimat penyaring aktif (mis. "Jenis: Santunan · Cara bayar: Tunai"); null bila tanpa penyaring */
  keteranganPenyaring: string | null
  p: Pengaturan
}) {
  return (
    <>
      <Kop namaStm={p.namaStm} alamat={p.alamat} judul="Rincian Kas per Jenis" rentang={rentang} />
      <StatusBukuCetak buku={buku} />
      {keteranganPenyaring && <p style={{ margin: '-6pt 0 10pt', fontWeight: 600 }}>Hanya menampilkan: {keteranganPenyaring}</p>}

      <BagianArah judul="Uang Masuk" kelompok={rincian.masuk} total={rincian.totalMasuk} kosong="Tidak ada uang masuk dalam rentang ini." />
      <BagianArah judul="Uang Keluar" kelompok={rincian.keluar} total={rincian.totalKeluar} kosong="Tidak ada uang keluar dalam rentang ini." />

      <section className="rekap-jenis">
        <h2 style={judulBagian}>Rekap per Jenis</h2>
        <table>
          <thead>
            <tr>
              <th>Jenis</th>
              <th className="angka" style={{ width: '14%' }}>Catatan</th>
              <th className="angka" style={{ width: '26%' }}>Jumlah (Rp)</th>
            </tr>
          </thead>
          <tbody>
            <BarisRekap judul="Uang Masuk" kelompok={rincian.masuk} total={rincian.totalMasuk} />
            <BarisRekap judul="Uang Keluar" kelompok={rincian.keluar} total={rincian.totalKeluar} />
          </tbody>
        </table>
      </section>

      <section className="rekap-jenis">
        <h2 style={judulBagian}>Ringkasan</h2>
        <table>
          <tbody>
            <tr><td style={{ width: '60%' }}><LabelSisaAwal asal={asal} /></td><td className="angka">{formatRupiah(ringkasan.sisaAwal)}</td></tr>
            <tr><td>Uang Masuk</td><td className="angka">{formatRupiah(ringkasan.masuk)}</td></tr>
            <tr><td>Uang Keluar</td><td className="angka">{formatRupiah(ringkasan.keluar)}</td></tr>
            <tr className="total"><td>Sisa Kas Akhir</td><td className="angka">{formatRupiah(ringkasan.sisaAkhir)}</td></tr>
          </tbody>
        </table>
        {keteranganPenyaring && (
          <p style={{ ...kecil, margin: '4pt 0 0' }}>
            Sisa Kas Awal dan Akhir menunjukkan uang kas sebenarnya, jadi tidak ikut disaring oleh pilihan di atas.
          </p>
        )}
      </section>

      <TandaTangan namaBendahara={p.namaBendahara} namaKetua={p.namaKetua} namaSekretaris={p.namaSekretaris} />
    </>
  )
}

function BagianArah({ judul, kelompok, total, kosong }: { judul: string; kelompok: KelompokJenis<BarisCatatan>[]; total: number; kosong: string }) {
  return (
    <section>
      <h2 style={{ ...judulBagian, borderBottom: '1px solid #111827', paddingBottom: '2pt' }}>{judul}</h2>
      {kelompok.length === 0 && <p style={{ color: '#6b7280', margin: '0 0 6pt' }}>{kosong}</p>}
      {kelompok.map((k) => (
        <TabelJenis key={k.jenisId} k={k} />
      ))}
      {kelompok.length > 0 && (
        <table style={{ marginTop: '6pt' }}>
          <tbody>
            <tr className="total">
              <td>Jumlah {judul} · {kelompok.reduce((a, k) => a + k.jumlah, 0)} catatan</td>
              <td className="angka" style={{ width: '20%' }}>{formatRupiah(total)}</td>
            </tr>
          </tbody>
        </table>
      )}
    </section>
  )
}

function TabelJenis({ k }: { k: KelompokJenis<BarisCatatan> }) {
  return (
    <div className="kelompok-jenis" style={{ marginTop: '8pt' }}>
      <h3 style={{ fontSize: '11pt', margin: '0 0 4pt' }}>
        {k.nama} <span style={{ fontWeight: 400, color: '#6b7280' }}>· {k.arah === 'masuk' ? 'uang masuk' : 'uang keluar'}</span>
      </h3>
      <table style={{ fontSize: '10pt' }}>
        <thead>
          <tr>
            <th style={{ width: '6%' }}>No</th>
            <th className="rapat" style={{ width: '12%' }}>Tanggal</th>
            <th className="rapat" style={{ width: '15%' }}>No. Bukti</th>
            <th>Keterangan</th>
            <th className="angka" style={{ width: '20%' }}>Jumlah (Rp)</th>
          </tr>
        </thead>
        <tbody>
          {k.baris.map((b, i) => (
            <tr key={b.id}>
              <td className="tengah">{i + 1}</td>
              <td className="rapat">{formatTanggalPendek(b.tanggal)}</td>
              <td className="rapat">{b.noBukti}</td>
              <td>
                {b.keterangan}
                {b.namaPihak ? ` — ${b.namaPihak}` : ''}
                {kalimatMeninggal(b) && <div style={kecil}>Meninggal: {kalimatMeninggal(b)}</div>}
                {b.namaPenyetor && <div style={kecil}>{b.arah === 'masuk' ? 'Disetor oleh' : 'Diserahkan oleh'}: {b.namaPenyetor}</div>}
                {b.nomorSetoran && <div style={kecil}>Setoran {b.nomorSetoran}</div>}
              </td>
              <td className="angka">{formatRupiah(b.jumlah)}</td>
            </tr>
          ))}
          <tr className="total">
            <td colSpan={4}>Subtotal {k.nama} · {k.jumlah} catatan</td>
            <td className="angka">{formatRupiah(k.total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function BarisRekap({ judul, kelompok, total }: { judul: string; kelompok: KelompokJenis<BarisCatatan>[]; total: number }) {
  return (
    <>
      <tr>
        <td colSpan={3} style={{ fontWeight: 600, background: '#f3f4f6' }}>{judul}</td>
      </tr>
      {kelompok.length === 0 && (
        <tr>
          <td colSpan={3} style={{ textAlign: 'center', color: '#6b7280' }}>Tidak ada</td>
        </tr>
      )}
      {kelompok.map((k) => (
        <tr key={k.jenisId}>
          <td>{k.nama}</td>
          <td className="angka">{k.jumlah}</td>
          <td className="angka">{formatRupiah(k.total)}</td>
        </tr>
      ))}
      <tr className="total">
        <td>Jumlah {judul}</td>
        <td className="angka">{kelompok.reduce((a, k) => a + k.jumlah, 0)}</td>
        <td className="angka">{formatRupiah(total)}</td>
      </tr>
    </>
  )
}
