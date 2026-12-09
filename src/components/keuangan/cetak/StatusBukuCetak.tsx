import type { InfoBuku } from '@/server/services/laporan'
import type { AsalSisaAwal } from '@/lib/sisa-kas'

const kecil = { fontSize: '8.5pt', color: '#6b7280' } as const

/**
 * Di bawah kop setiap cetakan laporan (docs/02 §6.2a, §7): peringatan penjaga bila angka tahun
 * yang ditutup berubah — menggantikan tanda Sementara — atau tanda Sementara bila rentang
 * menyentuh tahun yang belum ditutup.
 */
export function StatusBukuCetak({ buku }: { buku: InfoBuku }) {
  if (buku.berubah.length > 0) {
    return (
      <div style={{ border: '1.5px solid #b45309', background: '#fffbeb', padding: '6pt 8pt', margin: '-6pt 0 10pt', fontWeight: 600, color: '#92400e' }}>
        {buku.berubah.map((w) => (
          <p key={w.tahun} style={{ margin: 0 }}>
            Perhatian: {w.kalimat}
          </p>
        ))}
      </div>
    )
  }
  if (buku.sementara.length === 0) return null
  return <p style={{ ...kecil, margin: '-6pt 0 10pt', fontSize: '9.5pt' }}>Sementara — buku tahun {buku.sementara.join(', ')} belum ditutup.</p>
}

/** Sel "Sisa Kas Awal" beserta asal dan rinciannya, sebagai baris kecil di bawahnya. */
export function LabelSisaAwal({ asal, judul = 'Sisa Kas Awal' }: { asal: AsalSisaAwal; judul?: string }) {
  return (
    <>
      {judul}
      <div style={kecil}>{asal.label}</div>
      {asal.rincian && <div style={kecil}>{asal.rincian}</div>}
    </>
  )
}
