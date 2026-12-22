/** Ringkasan laporan (PRD 4.13). Masukan sudah difilter per rentang tanggal. */
import { jamAngkaWIB } from './nomor'
import type { Kas, Shift, Transaksi } from './tipe'

export const JAM_LAPORAN = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const

export interface Laporan {
  penjualan: number
  jumlahTransaksi: number
  rataRata: number
  porsi: number
  perJam: { jam: number; total: number }[]
  jamTeramai: number | null
  tunai: number
  qris: number
  terlaris: { slug: string; nama: string; qty: number }[]
  dibatalkan: { jumlah: number; nominal: number }
  kasMasuk: number
  kasKeluar: number
  selisih: { nilai: number; shift: number[] } | null
}

export function buatLaporan(transaksi: Transaksi[], kas: Kas[], shift: Shift[] = []): Laporan {
  const lunas = transaksi.filter((t) => t.status === 'lunas')
  const batal = transaksi.filter((t) => t.status === 'dibatalkan')
  const penjualan = lunas.reduce((a, t) => a + t.total, 0)

  const peta = new Map<number, number>()
  for (const t of lunas) {
    const j = Math.min(20, Math.max(10, jamAngkaWIB(t.lunasPada)))
    peta.set(j, (peta.get(j) ?? 0) + t.total)
  }
  const perJam = JAM_LAPORAN.map((jam) => ({ jam, total: peta.get(jam) ?? 0 }))
  const maks = perJam.reduce((a, b) => (b.total > a.total ? b : a), perJam[0])

  const qty = new Map<string, { nama: string; qty: number }>()
  for (const t of lunas)
    for (const b of t.baris) {
      if (!b.porsi) continue
      const x = qty.get(b.slug) ?? { nama: b.nama, qty: 0 }
      x.qty += b.qty
      qty.set(b.slug, x)
    }
  const terlaris = [...qty.entries()]
    .map(([slug, x]) => ({ slug, ...x }))
    .sort((a, b) => b.qty - a.qty || a.nama.localeCompare(b.nama))
    .slice(0, 5)

  const aktif = kas.filter((k) => k.status === 'aktif')
  const ditutup = shift.filter((s) => s.selisih !== undefined)

  return {
    penjualan,
    jumlahTransaksi: lunas.length,
    rataRata: lunas.length ? Math.round(penjualan / lunas.length) : 0,
    porsi: lunas.reduce((a, t) => a + t.porsi, 0),
    perJam,
    jamTeramai: maks.total > 0 ? maks.jam : null,
    tunai: lunas.reduce((a, t) => a + t.bayar.bagianTunai, 0),
    qris: lunas.reduce((a, t) => a + t.bayar.bagianQris, 0),
    terlaris,
    dibatalkan: { jumlah: batal.length, nominal: batal.reduce((a, t) => a + t.total, 0) },
    kasMasuk: aktif.filter((k) => k.jenis === 'masuk').reduce((a, k) => a + k.nominal, 0),
    kasKeluar: aktif.filter((k) => k.jenis === 'keluar').reduce((a, k) => a + k.nominal, 0),
    selisih: ditutup.length
      ? { nilai: ditutup.reduce((a, s) => a + (s.selisih ?? 0), 0), shift: ditutup.map((s) => s.nomor) }
      : null,
  }
}

export function persen(bagian: number, total: number): number {
  return total > 0 ? Math.round((bagian / total) * 100) : 0
}
