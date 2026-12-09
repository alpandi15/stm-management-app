'use client'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { simpanSaldoAwal } from '@/server/actions/pengaturan'
import { labelSisaManual } from '@/lib/sisa-kas'
import { formatRupiah } from '@/lib/rupiah'
import { formatTanggal, hariIni } from '@/lib/tanggal'
import { Kartu } from '@/components/ui/kartu'
import { Button } from '@/components/ui/button'
import { PilihTanggal } from '@/components/ui/pilih-tanggal'
import { Label } from '@/components/ui/label'
import { PesanGalat } from '@/components/ui/pesan-galat'
import { InputRupiah } from '@/components/keuangan/InputRupiah'

/**
 * Sisa Kas Tahun Sebelumnya (docs/01 §5.10 butir 3, dulu kartu Saldo Awal di Pengaturan):
 * satu-satunya sisa kas yang diketik manual. Terkunci begitu ada tahun yang Tutup Buku.
 */
export function KartuSisaKasTahunSebelumnya({ saldoAwal, tanggalMulai, tahunDitutup }: { saldoAwal: number; tanggalMulai: string; tahunDitutup: number | null }) {
  const router = useRouter()
  const [nilai, setNilai] = React.useState<number | null>(saldoAwal || null)
  const [mulaiPada, setMulaiPada] = React.useState(tanggalMulai)
  const [galat, setGalat] = React.useState<string | null>(null)
  const [sedangKirim, mulai] = React.useTransition()

  function simpan(e: React.FormEvent) {
    e.preventDefault()
    mulai(async () => {
      const hasil = await simpanSaldoAwal({ saldoAwal: nilai ?? 0, tanggalMulai: mulaiPada })
      if (!hasil.ok) {
        setGalat(hasil.pesan)
        return
      }
      setGalat(null)
      toast.success('Sisa kas tahun sebelumnya tersimpan. Semua laporan dihitung ulang.')
      router.refresh()
    })
  }

  const keterangan = 'Uang kas yang sudah ada saat pembukuan di aplikasi dimulai. Sisa kas tahun-tahun berikutnya datang dari Tutup Buku, tidak diketik ulang.'

  if (tahunDitutup !== null) {
    return (
      <Kartu judul="Sisa Kas Tahun Sebelumnya" keterangan={keterangan}>
        <div className="flex flex-col gap-1">
          <p className="text-label text-muted">{labelSisaManual(tanggalMulai)}</p>
          <p className="angka text-judul font-bold">{formatRupiah(saldoAwal)}</p>
          <p className="text-ket text-muted">Mulai pembukuan {formatTanggal(tanggalMulai)}</p>
        </div>
        <p className="mt-4 flex items-start gap-2 text-isi">
          <Lock className="mt-0.5 size-5 shrink-0 text-muted" />
          Terkunci karena buku {tahunDitutup} sudah ditutup. Untuk mengubahnya, buka kembali semua buku yang sudah ditutup, mulai dari tahun terakhir.
        </p>
      </Kartu>
    )
  }

  return (
    <Kartu judul="Sisa Kas Tahun Sebelumnya" keterangan={keterangan}>
      <div className="mb-4 flex items-start gap-3 rounded-input border border-warning bg-warning-soft p-3 text-warning">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <p className="text-isi font-medium">Mengubah angka atau tanggal ini mengubah Sisa Uang Kas dan semua laporan, termasuk yang sudah pernah dicetak.</p>
      </div>
      <form onSubmit={simpan} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="saldo-awal">{labelSisaManual(mulaiPada)}</Label>
          <InputRupiah id="saldo-awal" nilai={nilai} onUbah={setNilai} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="tanggal-mulai">Tanggal mulai pembukuan</Label>
          <PilihTanggal id="tanggal-mulai" className="sm:max-w-sm" nilai={mulaiPada} maks={hariIni()} onUbah={setMulaiPada} />
          <p className="text-ket text-muted">Catatan dengan tanggal sebelum ini tidak bisa dibuat. Pilih 1 Januari bila angka di atas adalah sisa kas akhir tahun lalu.</p>
        </div>
        <PesanGalat>{galat}</PesanGalat>
        <Button type="submit" ukuran="aksi" className="sm:w-fit" disabled={sedangKirim}>
          {sedangKirim ? 'Menyimpan…' : 'Simpan Sisa Kas'}
        </Button>
      </form>
    </Kartu>
  )
}
