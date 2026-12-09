'use client'
import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BookCheck, Lock, LockOpen } from 'lucide-react'
import { toast } from 'sonner'
import { aturPenguncian } from '@/server/actions/pengaturan'
import type { Pengaturan } from '@/server/db/schema'
import { akhirTahun, awalTahun } from '@/lib/sisa-kas'
import { formatTanggal, hariIni } from '@/lib/tanggal'
import { Kartu } from '@/components/ui/kartu'
import { Button } from '@/components/ui/button'
import { PilihTanggal } from '@/components/ui/pilih-tanggal'
import { Label } from '@/components/ui/label'

/**
 * Kunci Catatan (docs/02 §5.5; dulu "Tutup Pembukuan"): pagar terhadap salah sentuh, bisa dibuka
 * sendiri — tetapi tidak sampai ke tahun yang sudah Tutup Buku (itu lewat halaman Tutup Buku).
 */
export function KartuPenguncian({ p, tahunDitutup }: { p: Pengaturan; tahunDitutup: number | null }) {
  const router = useRouter()
  const batas = tahunDitutup !== null ? akhirTahun(tahunDitutup) : null
  const [sampai, setSampai] = React.useState('')
  const [sedangKirim, mulai] = React.useTransition()
  // Kunci manual = kunci yang melewati batas Tutup Buku (atau kunci apa pun bila belum ada tahun ditutup)
  const kunciManual = p.terkunciSampai && (!batas || p.terkunciSampai > batas) ? p.terkunciSampai : null

  function atur(nilai: string | null) {
    mulai(async () => {
      const hasil = await aturPenguncian(nilai)
      if (!hasil.ok) {
        toast.error(hasil.pesan)
        return
      }
      setSampai('')
      toast.success(nilai ? `Catatan sampai ${formatTanggal(nilai)} dikunci.` : 'Kunci catatan dibuka.')
      router.refresh()
    })
  }

  return (
    <Kartu judul="Kunci Catatan" keterangan="Setelah dikunci, catatan sampai tanggal itu tidak bisa dibuat, diubah, atau dihapus — pagar terhadap salah sentuh setelah laporan disahkan.">
      <div className="flex flex-col gap-4">
        {batas && (
          <p className="flex items-start gap-2 text-isi">
            <BookCheck className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              Catatan sampai <span className="font-bold">{formatTanggal(batas)}</span> terkunci karena Tutup Buku {tahunDitutup}. Untuk membukanya, pakai{' '}
              <Link href="/tutup-buku" className="font-semibold text-primary underline-offset-4 hover:underline">
                Buka Kembali di halaman Tutup Buku
              </Link>
              .
            </span>
          </p>
        )}
        {kunciManual ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-isi">
              <Lock className="size-5 text-warning" />
              Catatan sampai <span className="font-bold">{formatTanggal(kunciManual)}</span> dikunci.
            </p>
            <Button variant="sekunder" onClick={() => atur(null)} disabled={sedangKirim}>
              <LockOpen /> Buka Kunci
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="kunci-sampai">Kunci catatan sampai tanggal</Label>
              <PilihTanggal id="kunci-sampai" className="sm:w-80" nilai={sampai} min={tahunDitutup !== null ? awalTahun(tahunDitutup + 1) : undefined} maks={hariIni()} onUbah={setSampai} />
            </div>
            <Button onClick={() => sampai && atur(sampai)} disabled={sedangKirim || !sampai}>
              <Lock /> Kunci Catatan
            </Button>
          </div>
        )}
      </div>
    </Kartu>
  )
}

