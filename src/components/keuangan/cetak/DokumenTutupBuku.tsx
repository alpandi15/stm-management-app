import type { Pengaturan, TutupBuku } from '@/server/db/schema'
import type { RincianJenis } from '@/server/services/laporan-rumus'
import type { PeringatanBuku } from '@/server/services/laporan'
import { kalimatSelisih, type AsalSisaAwal } from '@/lib/sisa-kas'
import { formatRupiah, terbilang } from '@/lib/rupiah'
import { formatTanggal, hariLokal, type Rentang } from '@/lib/tanggal'
import { Kop } from './Kop'
import { LabelSisaAwal } from './StatusBukuCetak'
import { TandaTangan } from './TandaTangan'

const judulBagian = { fontSize: '12pt', margin: '14pt 0 6pt' } as const

/**
 * Berita Acara Tutup Buku satu tahun (docs/02 §7): angka beku saat ditutup, rincian per jenis,
 * Pemeriksaan Kas, uang nyata, catatan, kalimat penutup, tanda tangan.
 */
export function DokumenTutupBuku({
  buku,
  asal,
  rentang,
  rincianMasuk,
  rincianKeluar,
  peringatan,
  p,
}: {
  buku: TutupBuku
  asal: AsalSisaAwal
  rentang: Rentang
  rincianMasuk: RincianJenis[]
  rincianKeluar: RincianJenis[]
  peringatan: PeringatanBuku | null
  p: Pengaturan
}) {
  const T = buku.tahun
  const tanggalTutup = formatTanggal(hariLokal(buku.ditutupPada))
  const adaUangNyata = buku.kasTunai !== null || buku.kasRekening !== null
  const nyata = (buku.kasTunai ?? 0) + (buku.kasRekening ?? 0)
  return (
    <>
      <Kop namaStm={p.namaStm} alamat={p.alamat} judul={`Berita Acara Tutup Buku Tahun ${T}`} rentang={rentang} />
      {peringatan && (
        <div style={{ border: '1.5px solid #b45309', background: '#fffbeb', padding: '6pt 8pt', margin: '-6pt 0 10pt', fontWeight: 600, color: '#92400e' }}>
          Perhatian: {peringatan.kalimat}
        </div>
      )}

      <section>
        <h2 style={{ ...judulBagian, marginTop: 0 }}>Angka Tahun Buku {T}</h2>
        <table>
          <tbody>
            <tr><td style={{ width: '60%' }}><LabelSisaAwal asal={asal} /></td><td className="angka">{formatRupiah(buku.sisaAwal)}</td></tr>
            <tr><td>Uang Masuk</td><td className="angka">{formatRupiah(buku.masuk)}</td></tr>
            <tr><td>Uang Keluar</td><td className="angka">{formatRupiah(buku.keluar)}</td></tr>
            <tr className="total"><td>Sisa Kas Akhir</td><td className="angka">{formatRupiah(buku.sisaAkhir)}</td></tr>
            <tr><td>Jumlah Catatan</td><td className="angka">{buku.jumlahCatatan.toLocaleString('id-ID')}</td></tr>
          </tbody>
        </table>
        <p style={{ fontSize: '8.5pt', color: '#6b7280', margin: '4pt 0 0' }}>Angka dibekukan saat buku ditutup pada {tanggalTutup}.</p>
      </section>

      <Rincian judul="Rincian Uang Masuk per Jenis" baris={rincianMasuk} />
      <Rincian judul="Rincian Uang Keluar per Jenis" baris={rincianKeluar} />

      <section className="rekap-jenis">
        <h2 style={judulBagian}>Pemeriksaan dan Uang Nyata</h2>
        <table>
          <tbody>
            <tr><td style={{ width: '60%' }}>Pemeriksaan Kas saat ditutup</td><td className="angka">COCOK</td></tr>
            {adaUangNyata ? (
              <>
                <tr><td>Uang tunai di tangan</td><td className="angka">{buku.kasTunai === null ? '–' : formatRupiah(buku.kasTunai)}</td></tr>
                <tr><td>Uang di rekening</td><td className="angka">{buku.kasRekening === null ? '–' : formatRupiah(buku.kasRekening)}</td></tr>
                <tr><td>Jumlah uang nyata</td><td className="angka">{formatRupiah(nyata)}</td></tr>
                <tr className="total"><td>Selisih dengan Sisa Kas Akhir</td><td className="angka">{formatRupiah(nyata - buku.sisaAkhir)}</td></tr>
              </>
            ) : (
              <tr><td colSpan={2}>Uang nyata tidak dihitung.</td></tr>
            )}
          </tbody>
        </table>
        {adaUangNyata && <p style={{ margin: '4pt 0 0' }}>{kalimatSelisih(nyata, buku.sisaAkhir)}</p>}
        {buku.catatan && <p style={{ margin: '8pt 0 0' }}>Catatan: {buku.catatan}</p>}
      </section>

      <p style={{ margin: '16pt 0 0', textAlign: 'justify' }}>
        Dengan ini buku kas tahun {T} ditutup pada {tanggalTutup} dengan sisa kas <strong>{formatRupiah(buku.sisaAkhir)}</strong> ({terbilang(buku.sisaAkhir)} rupiah), yang menjadi
        sisa kas awal tahun {T + 1}.
      </p>

      <TandaTangan namaBendahara={p.namaBendahara} namaKetua={p.namaKetua} namaSekretaris={p.namaSekretaris} />
    </>
  )
}

function Rincian({ judul, baris }: { judul: string; baris: RincianJenis[] }) {
  return (
    <section className="rekap-jenis">
      <h2 style={judulBagian}>{judul}</h2>
      <table style={{ fontSize: '10pt' }}>
        <thead>
          <tr>
            <th>Jenis</th>
            <th className="angka" style={{ width: '14%' }}>Catatan</th>
            <th className="angka" style={{ width: '26%' }}>Jumlah (Rp)</th>
          </tr>
        </thead>
        <tbody>
          {baris.length === 0 && (
            <tr>
              <td colSpan={3} style={{ textAlign: 'center', color: '#6b7280' }}>Tidak ada</td>
            </tr>
          )}
          {baris.map((b) => (
            <tr key={b.jenisId}>
              <td>{b.nama}</td>
              <td className="angka">{b.jumlah}</td>
              <td className="angka">{formatRupiah(b.total)}</td>
            </tr>
          ))}
          <tr className="total">
            <td>Jumlah</td>
            <td className="angka">{baris.reduce((a, b) => a + b.jumlah, 0)}</td>
            <td className="angka">{formatRupiah(baris.reduce((a, b) => a + b.total, 0))}</td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}
