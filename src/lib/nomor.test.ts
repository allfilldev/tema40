import { describe, expect, it } from 'vitest'
import { epochWIB, formatNomor, formatNomorKas, geserTanggal, jamAngkaWIB, jamWIB, nomorBerikut, tanggalWIB } from './nomor'
import { buatLaporan } from './laporan'
import type { Transaksi } from './tipe'

describe('nomor dan tanggal WIB', () => {
  it('tanggal berganti di tengah malam WIB, bukan UTC', () => {
    const t = epochWIB('2026-12-18', 23, 30)
    expect(tanggalWIB(t)).toBe('2026-12-18')
    expect(tanggalWIB(t + 60 * 60_000)).toBe('2026-12-19')
    expect(jamWIB(epochWIB('2026-12-18', 10, 2))).toBe('10.02')
    expect(jamAngkaWIB(epochWIB('2026-12-18', 12, 59))).toBe(12)
  })
  it('format nomor', () => {
    expect(formatNomor(14)).toBe('#014')
    expect(formatNomorKas(2)).toBe('#K2')
    expect(nomorBerikut([])).toBe(1)
    expect(nomorBerikut([3, 1, 2])).toBe(4)
    expect(geserTanggal('2026-12-01', -1)).toBe('2026-11-30')
  })
})

describe('laporan', () => {
  const t = (jam: number, total: number, tunai: number, qris: number, status: 'lunas' | 'dibatalkan' = 'lunas'): Transaksi => ({
    id: String(Math.random()), nomor: 1, tanggal: '2026-12-18', shiftId: 's', kasir: 'Rina', tagihanId: 't', label: '', mode: 'makan',
    baris: [{ id: 'b', slug: 'bakso-urat', nama: 'Bakso Urat', harga: 18_000, qty: 2, porsi: true, catatan: [] }],
    porsi: 2, subtotal: total, biayaBungkus: 0, pajak: 0, total,
    bayar: { metode: 'campur', bagianTunai: tunai, bagianQris: qris, rincianUang: [], diterima: tunai, kembalian: 0 },
    lunasPada: epochWIB('2026-12-18', jam, 15), status,
  })
  it('puncak jam, tunai vs qris campur dipecah, batal dikeluarkan', () => {
    const l = buatLaporan([t(12, 100_000, 60_000, 40_000), t(12, 50_000, 50_000, 0), t(14, 30_000, 0, 30_000), t(13, 20_000, 20_000, 0, 'dibatalkan')], [])
    expect(l.penjualan).toBe(180_000)
    expect(l.jumlahTransaksi).toBe(3)
    expect(l.jamTeramai).toBe(12)
    expect(l.tunai).toBe(110_000)
    expect(l.qris).toBe(70_000)
    expect(l.dibatalkan).toEqual({ jumlah: 1, nominal: 20_000 })
    expect(l.terlaris[0]).toMatchObject({ slug: 'bakso-urat', qty: 6 })
  })
})
