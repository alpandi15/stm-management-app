// Pengelompokan catatan per jenis untuk dokumen Rincian Kas per Jenis (docs/02 §7).
// Fungsi murni: urutan kelompok mengikuti urutan baris masukan (query sudah mengurutkan
// uang masuk dulu, lalu jenis.urutan), subtotal dijumlahkan dari baris — semuanya bilangan
// bulat rupiah, jadi hasilnya persis sama dengan sum() SQL (diuji terhadap rincianPerJenis).

type Arah = 'masuk' | 'keluar'
type BarisMinimal = { jenisId: number; namaJenis: string; arah: Arah; jumlah: number }

export type KelompokJenis<T extends BarisMinimal> = {
  jenisId: number
  nama: string
  arah: Arah
  baris: T[]
  total: number
  jumlah: number
}

export type RincianKelompok<T extends BarisMinimal> = {
  masuk: KelompokJenis<T>[]
  keluar: KelompokJenis<T>[]
  totalMasuk: number
  totalKeluar: number
}

export function kelompokkanPerJenis<T extends BarisMinimal>(baris: T[]): RincianKelompok<T> {
  const peta = new Map<number, KelompokJenis<T>>()
  for (const b of baris) {
    let k = peta.get(b.jenisId)
    if (!k) {
      k = { jenisId: b.jenisId, nama: b.namaJenis, arah: b.arah, baris: [], total: 0, jumlah: 0 }
      peta.set(b.jenisId, k)
    }
    k.baris.push(b)
    k.total += b.jumlah
    k.jumlah += 1
  }
  const semua = Array.from(peta.values())
  const masuk = semua.filter((k) => k.arah === 'masuk')
  const keluar = semua.filter((k) => k.arah === 'keluar')
  return {
    masuk,
    keluar,
    totalMasuk: masuk.reduce((a, k) => a + k.total, 0),
    totalKeluar: keluar.reduce((a, k) => a + k.total, 0),
  }
}
