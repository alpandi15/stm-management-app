import { notFound, redirect } from 'next/navigation'
import { wajibSesi } from '@/server/auth/session'
import { ambilPengaturan } from '@/server/queries/pengaturan'
import { bacaParameterLaporan } from '@/server/queries/laporan'
import { catatanPerJenisDalamRentang, semuaCatatanDalamRentang } from '@/server/queries/transaksi'
import { ambilJenis } from '@/server/queries/jenis'
import { ambilAnggota } from '@/server/queries/anggota'
import { perubahanDalamRentang } from '@/server/queries/riwayat'
import { periksaKas, susunLaporan } from '@/server/services/laporan'
import { apakahDokumen, INFO_DOKUMEN, namaBerkasDokumen } from '@/lib/dokumen'
import { bacaUrutCetak } from '@/lib/urut-catatan'
import { kelompokkanPerJenis } from '@/lib/rincian-jenis'
import type { PenyaringLaporan } from '@/server/services/laporan-rumus'
import { BilahCetak } from '@/components/keuangan/cetak/BilahCetak'
import { DokumenRingkas } from '@/components/keuangan/cetak/DokumenRingkas'
import { DokumenBukuKas } from '@/components/keuangan/cetak/DokumenBukuKas'
import { DokumenRincianJenis } from '@/components/keuangan/cetak/DokumenRincianJenis'
import { DokumenPemeriksaan } from '@/components/keuangan/cetak/DokumenPemeriksaan'
import { Toaster } from '@/components/kerangka/Toaster'
import '../cetak.css'

export const dynamic = 'force-dynamic'

export function generateMetadata({ params }: { params: { dokumen: string } }) {
  const judul = apakahDokumen(params.dokumen) ? INFO_DOKUMEN[params.dokumen].judul : 'Cetak'
  return { title: `${judul} — Aplikasi Kas STM` }
}

// Halaman cetak (docs/02 §7): bersih tanpa sidebar, A4, memanggil window.print() saat siap.
// Parameter rentang/penyaring sama dengan halaman Laporan. Buku Kas mengabaikan penyaring
// jenis/cara bayar — saldo berjalan hanya bermakna untuk seluruh catatan. `?urut=` hanya
// urutan cetak (bawaan terlama dulu), bukan urutan tabel di halaman Laporan.
export default async function HalamanCetak({ params, searchParams }: { params: { dokumen: string }; searchParams: Record<string, string | undefined> }) {
  await wajibSesi()
  if (!apakahDokumen(params.dokumen)) notFound()
  const p = ambilPengaturan()
  if (!p) redirect('/setup')

  const dokumen = params.dokumen
  const info = INFO_DOKUMEN[dokumen]
  const { periode, rentang, jenisId, metode, penyetor } = bacaParameterLaporan(searchParams)
  // Rincian per Jenis mengikuti penyaring Laporan selengkapnya (termasuk penyetor), seperti di layar
  const penyaring: PenyaringLaporan | undefined =
    dokumen === 'buku-kas' ? undefined : dokumen === 'rincian-jenis' ? { jenisId, metode, penyetor } : { jenisId, metode }
  const laporan = susunLaporan(rentang, penyaring)
  const urut = bacaUrutCetak(searchParams.urut)
  const namaBerkas = namaBerkasDokumen(dokumen, periode, rentang)
  const otomatis = searchParams.cetak !== '0'

  return (
    <>
      <style>{`@page { size: A4 ${info.orientasi === 'lanskap' ? 'landscape' : 'portrait'}; margin: 15mm; }`}</style>
      <BilahCetak namaBerkas={namaBerkas} otomatis={otomatis} urut={info.punyaUrutan ? urut : undefined} />
      <main className={`dokumen ${info.orientasi}`}>
        {dokumen === 'ringkas' && <DokumenRingkas laporan={laporan} p={p} />}
        {dokumen === 'buku-kas' && <DokumenBukuKas baris={semuaCatatanDalamRentang(rentang)} sisaAwal={laporan.ringkasan.sisaAwal} rentang={rentang} urut={urut} p={p} />}
        {dokumen === 'rincian-jenis' && (
          <DokumenRincianJenis
            rincian={kelompokkanPerJenis(catatanPerJenisDalamRentang(rentang, penyaring, urut))}
            ringkasan={laporan.ringkasan}
            rentang={rentang}
            keteranganPenyaring={kalimatPenyaring({ jenisId, metode, penyetor })}
            p={p}
          />
        )}
        {dokumen === 'pemeriksaan' && <DokumenPemeriksaan pemeriksaan={periksaKas()} laporan={laporan} perubahan={perubahanDalamRentang(rentang, urut)} p={p} />}
      </main>
      <Toaster />
    </>
  )
}

/** Kalimat penyaring aktif untuk di bawah kop, mis. "Jenis: Santunan · Cara bayar: Tunai"; null bila tidak ada. */
function kalimatPenyaring({ jenisId, metode, penyetor }: PenyaringLaporan): string | null {
  const bagian: string[] = []
  if (jenisId) bagian.push(`Jenis: ${ambilJenis(jenisId)?.nama ?? 'tidak dikenal'}`)
  if (metode) bagian.push(`Cara bayar: ${metode === 'tunai' ? 'Tunai' : 'Transfer'}`)
  if (penyetor === 'bendahara') bagian.push('Penyetor: bendahara sendiri')
  else if (penyetor) bagian.push(`Penyetor: ${ambilAnggota(penyetor)?.nama ?? 'tidak dikenal'}`)
  return bagian.length ? bagian.join(' · ') : null
}
