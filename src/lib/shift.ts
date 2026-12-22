/** Hitung laci dan selisih (PRD 6). */
import type { Kas, Transaksi } from './tipe'

export function dihitungPecahan(pecahan: Record<string, number>, koin = 0): number {
  return Object.entries(pecahan).reduce((a, [nilai, jumlah]) => a + Number(nilai) * (jumlah || 0), 0) + (koin || 0)
}

export interface RingkasLaci {
  modalAwal: number
  /** tunai bersih semua transaksi yang dibayar di shift (termasuk yang lalu dibatalkan) */
  tunaiMasuk: number
  /** tunai lunas yang masih berlaku */
  penjualanTunai: number
  tunaiDikembalikan: number
  kasMasuk: number
  kasKeluar: number
  seharusnya: number
}

/**
 * seharusnya = modal + Σ bagianTunai transaksi yang dibayar di shift
 *            − Σ bagianTunai transaksi dibatalkan dengan uang dikembalikan
 *            + Σ kas masuk aktif − Σ kas keluar aktif
 * Transaksi batal tanpa uang dikembalikan: uangnya tetap di laci.
 */
export function hitungLaci(modalAwal: number, transaksi: Transaksi[], kas: Kas[]): RingkasLaci {
  const tunaiMasuk = transaksi.reduce((a, t) => a + t.bayar.bagianTunai, 0)
  const penjualanTunai = transaksi.filter((t) => t.status === 'lunas').reduce((a, t) => a + t.bayar.bagianTunai, 0)
  const tunaiDikembalikan = transaksi
    .filter((t) => t.status === 'dibatalkan' && t.batal?.uangDikembalikan)
    .reduce((a, t) => a + t.bayar.bagianTunai, 0)
  const aktif = kas.filter((k) => k.status === 'aktif')
  const kasMasuk = aktif.filter((k) => k.jenis === 'masuk').reduce((a, k) => a + k.nominal, 0)
  const kasKeluar = aktif.filter((k) => k.jenis === 'keluar').reduce((a, k) => a + k.nominal, 0)
  return {
    modalAwal,
    tunaiMasuk,
    penjualanTunai,
    tunaiDikembalikan,
    kasMasuk,
    kasKeluar,
    seharusnya: modalAwal + tunaiMasuk - tunaiDikembalikan + kasMasuk - kasKeluar,
  }
}

export function selisih(dihitung: number, seharusnya: number): number {
  return dihitung - seharusnya
}

export type LabelSelisih = 'Kurang' | 'Lebih' | 'Pas'

export function labelSelisih(s: number): LabelSelisih {
  return s < 0 ? 'Kurang' : s > 0 ? 'Lebih' : 'Pas'
}
