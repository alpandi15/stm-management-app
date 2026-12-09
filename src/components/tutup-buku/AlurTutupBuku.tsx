'use client'
import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, BookCheck, CheckCircle2, Printer, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { tutupBuku } from '@/server/actions/tutup-buku'
import { formatRupiah } from '@/lib/rupiah'
import { kalimatSelisih } from '@/lib/sisa-kas'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PesanGalat } from '@/components/ui/pesan-galat'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { InputRupiah } from '@/components/keuangan/InputRupiah'

export type RingkasTahun = { sisaAwal: number; masuk: number; keluar: number; sisaAkhir: number; jumlahCatatan: number }

/**
 * Alur Tutup Buku (docs/01 §5.10): panel geser, tiga langkah, satu pertanyaan per layar —
 * periksa angka, hitung uang nyata (boleh dilewati), konfirmasi.
 */
export function AlurTutupBuku({
  tahun,
  ringkas,
  asal,
  cocok,
  sebelumAkhirTahun,
}: {
  tahun: number
  ringkas: RingkasTahun
  asal: string
  cocok: boolean
  /** Hari ini masih sebelum 31 Desember tahun itu */
  sebelumAkhirTahun: boolean
}) {
  const router = useRouter()
  const [buka, setBuka] = React.useState(false)
  const [langkah, setLangkah] = React.useState<1 | 2 | 3 | 'selesai'>(1)
  const [tunai, setTunai] = React.useState<number | null>(null)
  const [rekening, setRekening] = React.useState<number | null>(null)
  const [catatan, setCatatan] = React.useState('')
  const [galat, setGalat] = React.useState<string | null>(null)
  // Hasil dari aksi itu sendiri: setelah menutup, halaman disegarkan dan kartu pindah ke tahun
  // berikutnya — layar "selesai" tidak boleh ikut membaca tahun/angka yang baru itu.
  const [hasil, setHasil] = React.useState<{ tahun: number; sisaAkhir: number } | null>(null)
  const [sedangKirim, mulai] = React.useTransition()

  const adaUangNyata = tunai !== null || rekening !== null
  const nyata = (tunai ?? 0) + (rekening ?? 0)

  function ubahBuka(b: boolean) {
    setBuka(b)
    if (!b) {
      if (langkah === 'selesai') router.refresh()
      setLangkah(1)
      setGalat(null)
      setHasil(null)
    }
  }

  function kirim() {
    mulai(async () => {
      const h = await tutupBuku({ tahun, kasTunai: tunai, kasRekening: rekening, catatan: catatan.trim() || null })
      if (!h.ok) {
        setGalat(h.pesan)
        return
      }
      setGalat(null)
      setHasil(h.data)
      setTunai(null)
      setRekening(null)
      setCatatan('')
      setLangkah('selesai')
      toast.success(`Buku ${h.data.tahun} ditutup.`)
    })
  }

  const Angka = ({ label, nilai, tebal }: { label: string; nilai: number; tebal?: boolean }) => (
    <div className={cn('flex items-baseline justify-between gap-3', tebal && 'border-t border-border pt-2')}>
      <span className={cn('text-isi', tebal ? 'font-semibold' : 'text-muted')}>{label}</span>
      <span className={cn('angka', tebal ? 'text-judul-kartu font-bold' : 'font-semibold')}>{formatRupiah(nilai)}</span>
    </div>
  )

  return (
    <Sheet open={buka} onOpenChange={ubahBuka}>
      <Button ukuran="aksi" onClick={() => setBuka(true)} disabled={!cocok}>
        <BookCheck /> Tutup Buku {tahun}
      </Button>
      <SheetContent judul={langkah === 'selesai' && hasil ? `Buku ${hasil.tahun} ditutup` : `Tutup Buku ${tahun}`} aria-describedby={undefined}>
        {langkah !== 'selesai' && (
          <ol className="flex items-center gap-2" aria-label="Langkah">
            {[1, 2, 3].map((n) => (
              <li key={n} className={cn('h-2 flex-1 rounded-full', n <= langkah ? 'bg-primary' : 'bg-border')} aria-current={n === langkah ? 'step' : undefined}>
                <span className="sr-only">Langkah {n} dari 3</span>
              </li>
            ))}
          </ol>
        )}

        {langkah === 1 && (
          <div className="flex flex-col gap-4">
            <p className="text-isi font-semibold">Periksa angka tahun {tahun}</p>
            <div className="flex flex-col gap-2 rounded-kartu border border-border p-4">
              <Angka label="Sisa Kas Awal" nilai={ringkas.sisaAwal} />
              <p className="-mt-1 text-ket text-muted">{asal}</p>
              <Angka label="Uang Masuk" nilai={ringkas.masuk} />
              <Angka label="Uang Keluar" nilai={ringkas.keluar} />
              <Angka label="Sisa Kas Akhir" nilai={ringkas.sisaAkhir} tebal />
              <p className="text-ket text-muted">{ringkas.jumlahCatatan.toLocaleString('id-ID')} catatan</p>
            </div>
            <p className={cn('flex items-center gap-2 text-isi font-semibold', cocok ? 'text-masuk' : 'text-keluar')}>
              {cocok ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
              Pemeriksaan Kas {cocok ? 'cocok' : 'belum cocok'}
            </p>
            {sebelumAkhirTahun && (
              <div className="flex items-start gap-3 rounded-input border border-warning bg-warning-soft p-3 text-warning">
                <AlertTriangle className="mt-0.5 size-5 shrink-0" />
                <p className="text-isi font-medium">Catatan bertanggal sampai 31 Desember {tahun} tidak bisa ditambah setelah ini, kecuali buku dibuka kembali.</p>
              </div>
            )}
            <Button ukuran="aksi" onClick={() => setLangkah(2)}>
              Lanjut
            </Button>
          </div>
        )}

        {langkah === 2 && (
          <div className="flex flex-col gap-4">
            <p className="text-isi font-semibold">Hitung uang nyata (boleh dilewati)</p>
            <p className="text-ket text-muted">Isi bila Anda sudah menghitung uang di tangan dan di rekening. Angkanya ikut tercetak di Berita Acara.</p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="kas-tunai">Uang tunai di tangan</Label>
              <InputRupiah id="kas-tunai" nilai={tunai} onUbah={setTunai} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="kas-rekening">Uang di rekening</Label>
              <InputRupiah id="kas-rekening" nilai={rekening} onUbah={setRekening} />
            </div>
            {adaUangNyata && (
              <div className={cn('rounded-input p-3 text-isi', nyata === ringkas.sisaAkhir ? 'bg-masuk-soft text-masuk' : 'bg-warning-soft text-warning')}>
                <p className="font-semibold">{kalimatSelisih(nyata, ringkas.sisaAkhir)}</p>
                {nyata !== ringkas.sisaAkhir && (
                  <p className="mt-1">
                    Catat koreksinya dulu supaya buku sesuai uang nyata.{' '}
                    <Link href={`/catatan/baru?jenis=${nyata > ringkas.sisaAkhir ? 'masuk' : 'keluar'}`} className="font-semibold underline underline-offset-4">
                      Buka form catat
                    </Link>
                  </p>
                )}
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="catatan-tutup">Catatan (opsional)</Label>
              <Textarea id="catatan-tutup" value={catatan} maxLength={500} onChange={(e) => setCatatan(e.target.value)} placeholder="Contoh: disahkan di rapat akhir tahun" />
            </div>
            <div className="flex gap-3">
              <Button variant="sekunder" ukuran="aksi" onClick={() => setLangkah(1)}>
                Kembali
              </Button>
              <Button ukuran="aksi" className="flex-1" onClick={() => setLangkah(3)}>
                {adaUangNyata ? 'Lanjut' : 'Lewati'}
              </Button>
            </div>
          </div>
        )}

        {langkah === 3 && (
          <div className="flex flex-col gap-4">
            <p className="text-isi">
              Tutup buku {tahun} dengan sisa kas <span className="angka font-bold">{formatRupiah(ringkas.sisaAkhir)}</span>? Sisa ini menjadi sisa kas awal {tahun + 1}, dan catatan tahun {tahun}{' '}
              dikunci.
            </p>
            {adaUangNyata && <p className="text-ket text-muted">Uang nyata dihitung {formatRupiah(nyata)}. {kalimatSelisih(nyata, ringkas.sisaAkhir)}</p>}
            <PesanGalat>{galat}</PesanGalat>
            <div className="flex gap-3">
              <Button variant="sekunder" ukuran="aksi" onClick={() => setLangkah(2)} disabled={sedangKirim}>
                Kembali
              </Button>
              <Button ukuran="aksi" className="flex-1" onClick={kirim} disabled={sedangKirim}>
                <BookCheck /> {sedangKirim ? 'Menutup…' : 'Tutup Buku'}
              </Button>
            </div>
          </div>
        )}

        {langkah === 'selesai' && hasil && (
          <div className="flex flex-col gap-4">
            <p className="flex items-start gap-2 text-isi">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-masuk" />
              <span>
                Buku {hasil.tahun} ditutup dengan sisa kas <span className="angka font-bold">{formatRupiah(hasil.sisaAkhir)}</span>. Angka ini menjadi sisa kas awal {hasil.tahun + 1}.
              </span>
            </p>
            <Button asChild ukuran="aksi">
              <Link href={`/cetak/tutup-buku?tahun=${hasil.tahun}`}>
                <Printer /> Cetak Berita Acara
              </Link>
            </Button>
            <Button variant="sekunder" ukuran="aksi" onClick={() => ubahBuka(false)}>
              Kembali
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
