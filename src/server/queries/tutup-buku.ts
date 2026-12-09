import 'server-only'
import { asc, desc, eq } from 'drizzle-orm'
import { db } from '@/server/db'
import { sisaAwalPindahan, tutupBuku, tutupBukuLog, type TutupBuku } from '@/server/db/schema'

// Pembacaan status tahun buku (docs/02 §5.8). Dipisah dari services/tutup-buku.ts supaya
// penguncian dan service transaksi bisa membacanya tanpa saling mengimpor.

export function semuaTutupBuku(): TutupBuku[] {
  return db.select().from(tutupBuku).orderBy(asc(tutupBuku.tahun)).all()
}

export function ambilTutupBuku(tahun: number): TutupBuku | null {
  return db.select().from(tutupBuku).where(eq(tutupBuku.tahun, tahun)).get() ?? null
}

/** Tahun terakhir yang berstatus ditutup, atau null. Penutupan berurutan, jadi ini batas kunci tahunan. */
export function tahunTerakhirDitutup(): number | null {
  const b = db.select({ tahun: tutupBuku.tahun }).from(tutupBuku).where(eq(tutupBuku.status, 'ditutup')).orderBy(desc(tutupBuku.tahun)).get()
  return b?.tahun ?? null
}

/** Sudah adakah tahun yang ditutup — Sisa Kas Tahun Sebelumnya dan pemindahan terkunci bila ya. */
export function adaTahunDitutup(): boolean {
  return tahunTerakhirDitutup() !== null
}

export function apakahCatatanPindahan(transaksiId: number): boolean {
  return !!db.select({ id: sisaAwalPindahan.id }).from(sisaAwalPindahan).where(eq(sisaAwalPindahan.transaksiId, transaksiId)).get()
}

export function idCatatanPindahan(): Set<number> {
  return new Set(db.select({ id: sisaAwalPindahan.transaksiId }).from(sisaAwalPindahan).all().map((b) => b.id))
}

export type EntriLogBuku = { id: number; tahun: number; aksi: 'tutup' | 'buka'; data: Record<string, unknown>; waktu: number }

export function logTutupBuku(): EntriLogBuku[] {
  return db
    .select()
    .from(tutupBukuLog)
    .orderBy(desc(tutupBukuLog.dibuatPada), desc(tutupBukuLog.id))
    .all()
    .map((b) => ({ id: b.id, tahun: b.tahun, aksi: b.aksi, data: JSON.parse(b.data) as Record<string, unknown>, waktu: b.dibuatPada }))
}
