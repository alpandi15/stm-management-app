/**
 * Saldo setelah setiap catatan, dihitung dari sisa kas awal. `baris` harus urut tanggal naik;
 * pemanggil yang menampilkan "terbaru dulu" membalik hasilnya, bukan masukannya (docs/02 §7).
 */
export function saldoBerjalan(sisaAwal: number, baris: ReadonlyArray<{ arah: 'masuk' | 'keluar'; jumlah: number }>): number[] {
  let saldo = sisaAwal
  return baris.map((b) => (saldo += b.arah === 'masuk' ? b.jumlah : -b.jumlah))
}
