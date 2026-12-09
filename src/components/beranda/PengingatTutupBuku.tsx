import Link from 'next/link'
import { AlertTriangle, BookCheck } from 'lucide-react'
import type { PeringatanBuku } from '@/server/services/laporan'
import { Button } from '@/components/ui/button'

/**
 * Di bawah kartu sisa kas (docs/01 §5.3): pengingat tenang bila buku tahun lalu belum ditutup
 * (mulai 1 Januari), dan peringatan menetap bila angka tahun yang ditutup berubah (docs/02 §5.8b).
 */
export function PengingatTutupBuku({ tahunBelumDitutup, peringatan }: { tahunBelumDitutup: number | null; peringatan: PeringatanBuku[] }) {
  return (
    <>
      {peringatan.map((w) => (
        <div key={w.tahun} role="alert" className="flex flex-col gap-3 rounded-kartu border border-warning bg-warning-soft p-4 text-warning sm:flex-row sm:items-center">
          <AlertTriangle className="size-6 shrink-0" />
          <p className="flex-1 text-isi font-medium">{w.kalimat}</p>
          <Button asChild variant="sekunder">
            <Link href="/tutup-buku">Buka Tutup Buku</Link>
          </Button>
        </div>
      ))}
      {tahunBelumDitutup !== null && (
        <div role="status" className="flex flex-col gap-3 rounded-kartu border border-primary bg-primary-soft p-4 sm:flex-row sm:items-center">
          <BookCheck className="size-6 shrink-0 text-primary" />
          <p className="flex-1 text-isi font-medium">Buku tahun {tahunBelumDitutup} belum ditutup.</p>
          <Button asChild>
            <Link href="/tutup-buku">Tutup Buku</Link>
          </Button>
        </div>
      )}
    </>
  )
}
