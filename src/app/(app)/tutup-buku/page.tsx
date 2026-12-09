import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle, CheckCircle2, Printer, XCircle } from 'lucide-react'
import { wajibSesi } from '@/server/auth/session'
import { ambilJenisMenurutKode } from '@/server/queries/jenis'
import { ambilPengaturan } from '@/server/queries/pengaturan'
import { semuaTutupBuku, tahunTerakhirDitutup } from '@/server/queries/tutup-buku'
import { asalSisaAwal, hitungSisaKas, periksaKas, periksaTutupBuku } from '@/server/services/laporan'
import { catatanBisaDipindah, daftarPindahan, ringkasanTahunBuku, tahunBisaDitutup } from '@/server/services/tutup-buku'
import { akhirTahun, rentangTahunBuku, tahunDari } from '@/lib/sisa-kas'
import { formatRupiah } from '@/lib/rupiah'
import { formatTanggal, hariIni, hariLokal } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { JudulHalaman } from '@/components/ui/judul-halaman'
import { Kartu } from '@/components/ui/kartu'
import { AlurTutupBuku } from '@/components/tutup-buku/AlurTutupBuku'
import { TombolBukaKembali } from '@/components/tutup-buku/TombolBukaKembali'
import { KartuSisaKasTahunSebelumnya } from '@/components/tutup-buku/KartuSisaKasTahunSebelumnya'
import { KartuPindahkan } from '@/components/tutup-buku/KartuPindahkan'

export const dynamic = 'force-dynamic'

// Tutup Buku (docs/01 §5.10, aturan docs/02 §5.8): kartu tahun yang bisa ditutup, daftar tahun
// buku, Sisa Kas Tahun Sebelumnya, dan pemindahan catatan yang terlanjur dicatat sebagai uang masuk.
export default async function HalamanTutupBuku({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  await wajibSesi()
  const p = ambilPengaturan()
  if (!p) redirect('/setup')

  const hari = hariIni()
  const tahunIni = tahunDari(hari)
  const tahunBisa = tahunBisaDitutup(hari)
  const ditutup = tahunTerakhirDitutup()
  const cocok = periksaKas().cocok
  const peringatan = periksaTutupBuku()
  const peta = new Map(semuaTutupBuku().map((b) => [b.tahun, b]))

  // Daftar tahun buku: dari tahun mulai pembukuan sampai tahun berjalan, terbaru di atas
  const tahunAwal = tahunDari(p.tanggalMulai)
  const daftarTahun: number[] = []
  for (let t = Math.max(tahunIni, ditutup ?? 0); t >= tahunAwal; t--) daftarTahun.push(t)

  const calon = ditutup === null ? catatanBisaDipindah() : []
  const tahunCalon = [...new Set(calon.map((c) => tahunDari(c.tanggal)))]
  const masukPerTahun = Object.fromEntries(tahunCalon.map((t) => [t, ringkasanTahunBuku(t).masuk]))
  const jenisLain = ambilJenisMenurutKode('PM09')

  return (
    <div className="flex flex-col gap-6">
      <JudulHalaman>Tutup Buku</JudulHalaman>

      {searchParams.galat === 'belum-ditutup' && (
        <p role="status" className="rounded-kartu border border-warning bg-warning-soft p-4 text-isi font-medium text-warning">
          Berita Acara Tutup Buku hanya bisa dicetak untuk tahun yang sudah ditutup.
        </p>
      )}
      {peringatan.map((w) => (
        <div key={w.tahun} role="alert" className="flex items-start gap-3 rounded-kartu border border-warning bg-warning-soft p-4 text-warning">
          <AlertTriangle className="mt-0.5 size-6 shrink-0" />
          <p className="text-isi font-medium">{w.kalimat}</p>
        </div>
      ))}

      {tahunBisa !== null ? (
        <KartuTahun tahun={tahunBisa} cocok={cocok} hari={hari} tanggalMulai={p.tanggalMulai} />
      ) : (
        <Kartu judul={ditutup !== null ? `Buku ${ditutup} sudah ditutup` : 'Belum ada buku yang bisa ditutup'}>
          <p className="text-isi">
            {ditutup !== null ? `Buku ${ditutup + 1} bisa ditutup mulai 1 Januari ${ditutup + 1}.` : `Buku ${tahunAwal} bisa ditutup mulai 1 Januari ${tahunAwal}.`}
          </p>
        </Kartu>
      )}

      <Kartu judul="Tahun Buku" keterangan="Setiap tahun ditutup berurutan. Hanya tahun terakhir yang ditutup yang bisa dibuka kembali.">
        <ul className="flex flex-col divide-y divide-border">
          {daftarTahun.map((t) => {
            const b = peta.get(t)
            const status = b?.status ?? 'belum'
            const angka = b?.status === 'ditutup' ? b : ringkasanTahunBuku(t)
            const berubah = peringatan.find((w) => w.tahun === t)
            return (
              <li key={t} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-judul-kartu font-semibold">{t}</span>
                    <span
                      className={cn(
                        'rounded-badge px-3 py-0.5 text-ket font-semibold',
                        status === 'ditutup' ? 'bg-masuk-soft text-masuk' : status === 'dibuka' ? 'bg-warning-soft text-warning' : 'bg-bg text-muted',
                      )}
                    >
                      {status === 'ditutup' ? `Ditutup ${formatTanggal(hariLokal(b!.ditutupPada))}` : status === 'dibuka' ? 'Dibuka kembali' : 'Belum ditutup'}
                    </span>
                  </p>
                  <p className="angka text-isi text-muted">
                    {formatRupiah(angka.sisaAwal)} → <span className="font-semibold text-text">{formatRupiah(angka.sisaAkhir)}</span>
                  </p>
                  {status === 'dibuka' && b?.alasanBuka && <p className="text-ket text-muted">Alasan dibuka: {b.alasanBuka}</p>}
                  {berubah && <p className="text-ket font-semibold text-warning">Angka berubah setelah ditutup — tutup ulang setelah diperiksa.</p>}
                </div>
                {status === 'ditutup' && (
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="sekunder">
                      <Link href={`/cetak/tutup-buku?tahun=${t}`}>
                        <Printer /> Cetak Berita Acara
                      </Link>
                    </Button>
                    {t === ditutup && <TombolBukaKembali tahun={t} />}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </Kartu>

      <KartuSisaKasTahunSebelumnya saldoAwal={p.saldoAwal} tanggalMulai={p.tanggalMulai} tahunDitutup={ditutup} />

      <KartuPindahkan
        calon={calon.map((c) => ({ id: c.id, noBukti: c.noBukti, tanggal: c.tanggal, jenisId: c.jenisId, namaJenis: c.namaJenis, keterangan: c.keterangan, namaPihak: c.namaPihak, jumlah: c.jumlah }))}
        pindahan={daftarPindahan()}
        saldoAwal={p.saldoAwal}
        tanggalMulai={p.tanggalMulai}
        sisaKas={hitungSisaKas()}
        masukPerTahun={masukPerTahun}
        jenisLainId={jenisLain?.id ?? null}
        tahunDitutup={ditutup}
      />
    </div>
  )
}

/** Kartu tahun yang bisa ditutup sekarang (docs/01 §5.10 butir 1). */
function KartuTahun({ tahun, cocok, hari, tanggalMulai }: { tahun: number; cocok: boolean; hari: string; tanggalMulai: string }) {
  const r = ringkasanTahunBuku(tahun)
  const asal = asalSisaAwal(rentangTahunBuku(tahun, tanggalMulai).awal)
  const Angka = ({ label, nilai, ket }: { label: string; nilai: number; ket?: string }) => (
    <div className="rounded-input border border-border p-4">
      <p className="text-label text-muted">{label}</p>
      <p className={cn('angka mt-1 text-judul-kartu font-bold', nilai < 0 && 'text-keluar')}>{formatRupiah(nilai)}</p>
      {ket && <p className="mt-1 text-ket text-muted">{ket}</p>}
    </div>
  )
  return (
    <Kartu judul={`Buku ${tahun}`} keterangan={`Rentang ${formatTanggal(rentangTahunBuku(tahun, tanggalMulai).awal)} sampai ${formatTanggal(akhirTahun(tahun))} · ${r.jumlahCatatan.toLocaleString('id-ID')} catatan`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Angka label="Sisa Kas Awal" nilai={r.sisaAwal} ket={asal.ringkas} />
        <Angka label="Uang Masuk" nilai={r.masuk} />
        <Angka label="Uang Keluar" nilai={r.keluar} />
        <Angka label="Sisa Kas Akhir" nilai={r.sisaAkhir} />
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className={cn('flex items-center gap-2 text-isi font-semibold', cocok ? 'text-masuk' : 'text-keluar')}>
          {cocok ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
          {cocok ? (
            'Pemeriksaan Kas cocok'
          ) : (
            <span>
              Pemeriksaan Kas belum cocok. Periksa{' '}
              <Link href="/riwayat" className="underline underline-offset-4">
                Riwayat
              </Link>{' '}
              dulu.
            </span>
          )}
        </p>
        <AlurTutupBuku tahun={tahun} ringkas={r} asal={asal.label} cocok={cocok} sebelumAkhirTahun={hari < akhirTahun(tahun)} />
      </div>
    </Kartu>
  )
}

