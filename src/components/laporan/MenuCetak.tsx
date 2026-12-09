'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Printer } from 'lucide-react'
import { DOKUMEN_LAPORAN, INFO_DOKUMEN } from '@/lib/dokumen'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

/**
 * Tombol Cetak di kanan atas Laporan: pilihan dokumen, membawa rentang & penyaring yang sedang
 * tampil. Urutan, halaman, dan jumlah baris tabel Laporan TIDAK dibawa — cetakan punya urutan
 * sendiri, bawaan terlama dulu (docs/02 §7).
 */
export function MenuCetak() {
  const params = useSearchParams()
  const salinan = new URLSearchParams(params.toString())
  for (const k of ['urut', 'hal', 'n']) salinan.delete(k)
  const q = salinan.toString()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ukuran="aksi">
          <Printer /> Cetak
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-72">
        {DOKUMEN_LAPORAN.map((d) => (
          <DropdownMenuItem key={d} asChild>
            <Link href={`/cetak/${d}${q ? `?${q}` : ''}`} className="flex-col items-start gap-0 py-2">
              <span className="font-semibold">{INFO_DOKUMEN[d].judul}</span>
              <span className="text-ket text-muted">{INFO_DOKUMEN[d].keterangan}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
