'use client'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { bukaKembaliBuku } from '@/server/actions/tutup-buku'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PesanGalat } from '@/components/ui/pesan-galat'

/** Buka Kembali (docs/01 §5.10): PIN dimasukkan ulang dan alasan wajib. Hanya tahun terakhir yang ditutup. */
export function TombolBukaKembali({ tahun }: { tahun: number }) {
  const router = useRouter()
  const [buka, setBuka] = React.useState(false)
  const [pin, setPin] = React.useState('')
  const [alasan, setAlasan] = React.useState('')
  const [galat, setGalat] = React.useState<{ pesan: string; field?: string } | null>(null)
  const [sedangKirim, mulai] = React.useTransition()

  function ubahBuka(b: boolean) {
    setBuka(b)
    if (!b) {
      setPin('')
      setAlasan('')
      setGalat(null)
    }
  }

  function kirim(e: React.FormEvent) {
    e.preventDefault()
    mulai(async () => {
      const hasil = await bukaKembaliBuku({ tahun, pin, alasan })
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, field: hasil.field })
        return
      }
      ubahBuka(false)
      toast.success(`Buku ${tahun} dibuka kembali. Tutup ulang setelah selesai memperbaiki.`)
      router.refresh()
    })
  }

  return (
    <Dialog open={buka} onOpenChange={ubahBuka}>
      <Button variant="sekunder" onClick={() => setBuka(true)}>
        <BookOpen /> Buka Kembali
      </Button>
      <DialogContent judul={`Buka kembali buku ${tahun}?`}>
        <DialogDescription className="text-isi text-muted">
          Catatan tahun {tahun} bisa diubah lagi. Setelah selesai, tutup ulang bukunya supaya sisa kas awal {tahun + 1} kembali resmi.
        </DialogDescription>
        <form onSubmit={kirim} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="pin-buka">PIN</Label>
            <Input
              id="pin-buka"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="angka tracking-[0.3em]"
              aria-invalid={galat?.field === 'pin'}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="alasan-buka">Alasan</Label>
            <Textarea id="alasan-buka" value={alasan} maxLength={300} onChange={(e) => setAlasan(e.target.value)} placeholder="Contoh: ada santunan Desember yang belum dicatat" aria-invalid={galat?.field === 'alasan'} />
          </div>
          <PesanGalat>{galat?.pesan ?? null}</PesanGalat>
          <Button type="submit" variant="bahaya" ukuran="aksi" disabled={sedangKirim || pin.length !== 6 || alasan.trim().length < 5}>
            {sedangKirim ? 'Membuka…' : `Buka Kembali Buku ${tahun}`}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
