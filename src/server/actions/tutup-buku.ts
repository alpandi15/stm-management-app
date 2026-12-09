'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { aksiTerlindungi } from '@/server/auth/session'
import { cocokPin } from '@/server/auth/pin'
import { GalatPengguna } from '@/server/galat'
import { ambilPengaturan } from '@/server/queries/pengaturan'
import * as service from '@/server/services/tutup-buku'
import { berhasil, gagal, type HasilAksi } from '@/lib/hasil'

// Server Action halaman Tutup Buku (docs/02 §5.8, docs/01 §5.10). Aturannya di service.

function tangkap<T>(fn: () => T): HasilAksi<T> {
  try {
    const hasil = fn()
    revalidatePath('/', 'layout') // sisa kas, laporan, kunci catatan — semuanya bisa berubah
    return berhasil(hasil)
  } catch (e) {
    if (e instanceof GalatPengguna) return gagal(e.message, e.field)
    throw e
  }
}

const rupiahOpsional = z.number().int('Isi dengan bilangan bulat rupiah.').min(0, 'Tidak boleh minus.').max(999_999_999_999).nullable()

const skemaTutup = z.object({
  tahun: z.number().int(),
  kasTunai: rupiahOpsional,
  kasRekening: rupiahOpsional,
  catatan: z.string().trim().max(500, 'Catatan terlalu panjang.').nullable(),
})

export const tutupBuku = aksiTerlindungi(async (input: z.infer<typeof skemaTutup>) => {
  const h = skemaTutup.safeParse(input)
  if (!h.success) return gagal(h.error.issues[0]?.message ?? 'Isian belum lengkap.', h.error.issues[0]?.path[0]?.toString())
  return tangkap(() => {
    const b = service.tutupBukuTahun(h.data)
    return { tahun: b.tahun, sisaAkhir: b.sisaAkhir }
  })
})

/** Buka kembali: PIN dimasukkan ulang (docs/02 §5.8b butir 6). */
export const bukaKembaliBuku = aksiTerlindungi(async (input: { tahun: number; pin: string; alasan: string }) => {
  const p = ambilPengaturan()
  if (!p) return gagal('Pengaturan tidak ditemukan.')
  if (!/^\d{6}$/.test(input.pin) || !(await cocokPin(input.pin, p.pinHash))) return gagal('PIN salah.', 'pin')
  return tangkap(() => {
    const b = service.bukaKembaliBuku({ tahun: input.tahun, alasan: input.alasan })
    return { tahun: b.tahun }
  })
})

export const pindahkanKeSisaAwal = aksiTerlindungi(async (input: { ids: number[]; jadikanAwalTahun: boolean }) => {
  if (!Array.isArray(input.ids) || !input.ids.every((n) => Number.isInteger(n))) return gagal('Pilihan catatan tidak dikenali.')
  return tangkap(() => service.pindahkanKeSisaAwal(input.ids, { jadikanAwalTahun: input.jadikanAwalTahun }))
})

export const batalkanPemindahan = aksiTerlindungi(async (transaksiId: number) => {
  if (!Number.isInteger(transaksiId)) return gagal('Catatan tidak dikenali.')
  return tangkap(() => {
    const t = service.batalkanPemindahan(transaksiId)
    return { noBukti: t.noBukti }
  })
})
