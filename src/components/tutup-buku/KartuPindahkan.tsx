'use client'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, ChevronDown, Lock, Search, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { batalkanPemindahan, pindahkanKeSisaAwal } from '@/server/actions/tutup-buku'
import { formatRupiah } from '@/lib/rupiah'
import { awalTahun, kurangiSehari, labelSisaManual, tahunDari } from '@/lib/sisa-kas'
import { formatTanggal, formatTanggalPendek } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { PesanGalat } from '@/components/ui/pesan-galat'

export type CalonPindahan = { id: number; noBukti: string; tanggal: string; jenisId: number; namaJenis: string; keterangan: string; namaPihak: string | null; jumlah: number }
export type Pindahan = { transaksiId: number; noBukti: string; tanggal: string; namaJenis: string; keterangan: string; jumlah: number }

/**
 * "Sisa tahun lalu terlanjur dicatat sebagai uang masuk?" (docs/01 §5.10 butir 4, docs/02 §5.8c).
 * Pilih catatan → lihat dampak → konfirmasi yang menyebut isinya. Hanya selama belum ada tahun ditutup.
 */
export function KartuPindahkan({
  calon,
  pindahan,
  saldoAwal,
  tanggalMulai,
  sisaKas,
  masukPerTahun,
  jenisLainId,
  tahunDitutup,
}: {
  calon: CalonPindahan[]
  pindahan: Pindahan[]
  saldoAwal: number
  tanggalMulai: string
  sisaKas: number
  masukPerTahun: Record<number, number>
  /** Jenis "Penerimaan Lain-lain" untuk saringan bawaan; null bila tidak ada */
  jenisLainId: number | null
  tahunDitutup: number | null
}) {
  const router = useRouter()
  const terkunci = tahunDitutup !== null
  const [terbuka, setTerbuka] = React.useState(pindahan.length > 0)
  const [modal, setModal] = React.useState(false)
  const [tahap, setTahap] = React.useState<'pilih' | 'dampak'>('pilih')
  const [hanyaLain, setHanyaLain] = React.useState(jenisLainId !== null)
  const [cari, setCari] = React.useState('')
  const [dipilih, setDipilih] = React.useState<Set<number>>(new Set())
  const [jadikanAwalTahun, setJadikanAwalTahun] = React.useState(true)
  const [galat, setGalat] = React.useState<string | null>(null)
  const [sedangKirim, mulai] = React.useTransition()

  const tampil = React.useMemo(() => {
    const q = cari.trim().toLowerCase()
    return calon.filter(
      (c) =>
        (!hanyaLain || c.jenisId === jenisLainId) &&
        (!q || `${c.noBukti} ${c.keterangan} ${c.namaPihak ?? ''} ${c.namaJenis}`.toLowerCase().includes(q)),
    )
  }, [calon, cari, hanyaLain, jenisLainId])

  const terpilih = calon.filter((c) => dipilih.has(c.id))
  const total = terpilih.reduce((a, c) => a + c.jumlah, 0)
  const bisaAwalTahun = !tanggalMulai.endsWith('-01-01')
  const mulaiBaru = bisaAwalTahun && jadikanAwalTahun ? awalTahun(tahunDari(tanggalMulai)) : tanggalMulai
  const tanggalTerakhir = terpilih.reduce((a, c) => (c.tanggal > a ? c.tanggal : a), '')
  const perTahun = terpilih.reduce<Record<number, number>>((a, c) => {
    const t = tahunDari(c.tanggal)
    a[t] = (a[t] ?? 0) + c.jumlah
    return a
  }, {})

  function ubahModal(b: boolean) {
    setModal(b)
    if (!b) {
      setTahap('pilih')
      setGalat(null)
    }
  }

  function centang(id: number, ya: boolean) {
    const s = new Set(dipilih)
    if (ya) s.add(id)
    else s.delete(id)
    setDipilih(s)
  }

  function pindahkan() {
    mulai(async () => {
      const hasil = await pindahkanKeSisaAwal({ ids: [...dipilih], jadikanAwalTahun: bisaAwalTahun && jadikanAwalTahun })
      if (!hasil.ok) {
        setGalat(hasil.pesan)
        return
      }
      toast.success(`${hasil.data.jumlah} catatan (${formatRupiah(hasil.data.total)}) dipindahkan menjadi Sisa Kas Tahun Sebelumnya.`)
      setDipilih(new Set())
      ubahModal(false)
      setTerbuka(true)
      router.refresh()
    })
  }

  function batalkan(p: Pindahan) {
    mulai(async () => {
      const hasil = await batalkanPemindahan(p.transaksiId)
      if (!hasil.ok) {
        toast.error(hasil.pesan)
        return
      }
      toast.success(`Pemindahan ${hasil.data.noBukti} dibatalkan. Catatannya kembali ke Catatan Kas.`)
      router.refresh()
    })
  }

  const kalimatKonfirmasi =
    terpilih.length === 1
      ? `Pindahkan ${terpilih[0].noBukti} ${formatRupiah(terpilih[0].jumlah)} (${terpilih[0].namaJenis}, ${formatTanggal(terpilih[0].tanggal)}) menjadi Sisa Kas Tahun Sebelumnya?`
      : `Pindahkan ${terpilih.length} catatan senilai ${formatRupiah(total)} menjadi Sisa Kas Tahun Sebelumnya?`

  return (
    <section aria-label="Pindahkan dari Catatan Kas" className="rounded-kartu border border-border bg-surface shadow-kartu">
      <button type="button" onClick={() => setTerbuka(!terbuka)} aria-expanded={terbuka} className="flex w-full items-center justify-between gap-3 p-6 text-left">
        <span>
          <span className="block text-judul-kartu font-semibold">Sisa tahun lalu terlanjur dicatat sebagai uang masuk?</span>
          <span className="mt-1 block text-ket text-muted">Pindahkan catatannya menjadi Sisa Kas Tahun Sebelumnya, supaya Uang Masuk tahun ini tidak terlihat lebih besar dari pemasukan sebenarnya.</span>
        </span>
        <ChevronDown className={cn('size-6 shrink-0 text-muted transition-transform', terbuka && 'rotate-180')} />
      </button>
      {terbuka && (
        <div className="flex flex-col gap-4 border-t border-border p-6">
          {pindahan.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-label text-muted">Sudah dipindahkan</p>
              <ul className="flex flex-col divide-y divide-border rounded-input border border-border">
                {pindahan.map((p) => (
                  <li key={p.transaksiId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <span className="text-isi">
                      <span className="font-semibold">{p.noBukti}</span> · {formatTanggal(p.tanggal)} · {p.namaJenis}
                      <span className="block text-ket text-muted">{p.keterangan}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="angka font-semibold">{formatRupiah(p.jumlah)}</span>
                      {!terkunci && (
                        <Button variant="halus" onClick={() => batalkan(p)} disabled={sedangKirim}>
                          <Undo2 /> Batalkan Pemindahan
                        </Button>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {terkunci ? (
            <p className="flex items-start gap-2 text-isi">
              <Lock className="mt-0.5 size-5 shrink-0 text-muted" />
              Pemindahan terkunci karena buku {tahunDitutup} sudah ditutup.
            </p>
          ) : (
            <Button variant="sekunder" className="sm:w-fit" onClick={() => setModal(true)} disabled={calon.length === 0}>
              Pilih Catatan
            </Button>
          )}
          {!terkunci && calon.length === 0 && <p className="text-ket text-muted">Tidak ada catatan uang masuk yang bisa dipindahkan.</p>}
        </div>
      )}

      <Dialog open={modal} onOpenChange={ubahModal}>
        <DialogContent judul={tahap === 'pilih' ? 'Pilih catatan sisa tahun lalu' : 'Dampak pemindahan'} className="max-w-2xl" aria-describedby={undefined}>
          {tahap === 'pilih' ? (
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
                <Input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nomor bukti atau keterangan" className="pl-11" autoFocus />
              </div>
              {jenisLainId !== null && (
                <div role="group" aria-label="Tampilkan" className="flex gap-2">
                  <Button variant={hanyaLain ? 'utama' : 'sekunder'} aria-pressed={hanyaLain} onClick={() => setHanyaLain(true)}>
                    Penerimaan Lain-lain
                  </Button>
                  <Button variant={!hanyaLain ? 'utama' : 'sekunder'} aria-pressed={!hanyaLain} onClick={() => setHanyaLain(false)}>
                    Semua uang masuk
                  </Button>
                </div>
              )}
              <ul className="flex max-h-[45vh] flex-col divide-y divide-border overflow-y-auto rounded-input border border-border">
                {tampil.length === 0 && <li className="px-4 py-6 text-center text-isi text-muted">Tidak ada catatan yang cocok. Coba &ldquo;Semua uang masuk&rdquo;.</li>}
                {tampil.map((c) => (
                  <li key={c.id}>
                    <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-bg">
                      <Checkbox checked={dipilih.has(c.id)} onCheckedChange={(v) => centang(c.id, v === true)} className="mt-0.5" />
                      <span className="flex-1 text-isi">
                        <span className="font-semibold">{c.noBukti}</span> · {formatTanggalPendek(c.tanggal)} · {c.namaJenis}
                        <span className="block text-ket text-muted">
                          {c.keterangan}
                          {c.namaPihak ? ` — ${c.namaPihak}` : ''}
                        </span>
                      </span>
                      <span className="angka font-semibold">{formatRupiah(c.jumlah)}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-isi">
                  {terpilih.length} dipilih · <span className="angka font-semibold">{formatRupiah(total)}</span>
                </p>
                <Button ukuran="aksi" onClick={() => setTahap('dampak')} disabled={terpilih.length === 0}>
                  Lihat Dampak <ArrowRight />
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 rounded-input border border-border p-4 text-isi">
                <Baris label={labelSisaManual(mulaiBaru)} dari={saldoAwal} ke={saldoAwal + total} />
                {Object.entries(perTahun).map(([t, n]) => (
                  <Baris key={t} label={`Uang Masuk ${t}`} dari={masukPerTahun[Number(t)] ?? 0} ke={(masukPerTahun[Number(t)] ?? 0) - n} />
                ))}
                <Baris label="Sisa uang kas sekarang" dari={sisaKas} ke={sisaKas} tetap />
              </dl>
              {tanggalTerakhir > mulaiBaru && (
                <p className="text-ket text-muted">
                  Sisa kas antara {formatTanggal(mulaiBaru)} dan {formatTanggal(kurangiSehari(tanggalTerakhir))} ikut naik, karena uangnya kini dihitung sejak awal pembukuan.
                </p>
              )}
              {bisaAwalTahun && (
                <label className="flex cursor-pointer items-start gap-3">
                  <Checkbox checked={jadikanAwalTahun} onCheckedChange={(v) => setJadikanAwalTahun(v === true)} className="mt-0.5" />
                  <span className="text-isi">
                    Jadikan tanggal mulai pembukuan 1 Januari {tahunDari(tanggalMulai)}
                    <span className="block text-ket text-muted">Sekarang {formatTanggal(tanggalMulai)}. Dengan 1 Januari, angkanya tercetak sebagai &ldquo;Sisa kas tahun {tahunDari(tanggalMulai) - 1}&rdquo;.</span>
                  </span>
                </label>
              )}
              <p className="text-isi font-semibold">{kalimatKonfirmasi}</p>
              <p className="text-ket text-muted">Catatannya dihapus dari Catatan Kas (tetap tercatat di Riwayat) dan bisa dibatalkan selama belum ada buku yang ditutup.</p>
              <PesanGalat>{galat}</PesanGalat>
              <div className="flex gap-3">
                <Button variant="sekunder" ukuran="aksi" onClick={() => setTahap('pilih')} disabled={sedangKirim}>
                  Kembali
                </Button>
                <Button ukuran="aksi" className="flex-1" onClick={pindahkan} disabled={sedangKirim}>
                  {sedangKirim ? 'Memindahkan…' : 'Pindahkan'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

function Baris({ label, dari, ke, tetap }: { label: string; dari: number; ke: number; tetap?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <dt className="text-muted">{label}</dt>
      <dd className="angka font-semibold">
        {formatRupiah(dari)} <span className="text-muted">→</span> {formatRupiah(ke)}
        {tetap && <span className="ml-2 text-ket font-normal text-masuk">tidak berubah</span>}
      </dd>
    </div>
  )
}
