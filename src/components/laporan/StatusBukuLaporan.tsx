import { AlertTriangle } from 'lucide-react'
import type { InfoBuku } from '@/server/services/laporan'

/**
 * Di bawah kalimat rentang Laporan (docs/01 §5.6): badge Sementara bila rentang menyentuh tahun
 * yang belum ditutup, dan peringatan penjaga bila angka tahun yang ditutup berubah (docs/02 §6.2a).
 */
export function StatusBukuLaporan({ buku }: { buku: InfoBuku }) {
  if (buku.berubah.length === 0 && buku.sementara.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      {buku.berubah.map((w) => (
        <p key={w.tahun} role="alert" className="flex items-start gap-2 rounded-input border border-warning bg-warning-soft p-3 text-isi font-medium text-warning">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          {w.kalimat}
        </p>
      ))}
      {buku.sementara.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-ket text-muted">
          <span className="rounded-badge bg-warning-soft px-3 py-0.5 font-semibold text-warning">Sementara</span>
          Buku tahun {buku.sementara.join(', ')} belum ditutup
        </p>
      )}
    </div>
  )
}
