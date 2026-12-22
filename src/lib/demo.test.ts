import { describe, expect, it } from 'vitest'
import { buatDataContoh } from './demo'
import { hitungTagihan } from './hitung'
import { buatLaporan } from './laporan'
import { epochWIB } from './nomor'

describe('data contoh', () => {
  const sekarang = epochWIB('2026-12-22', 13, 0)
  const a = buatDataContoh(sekarang)

  it('deterministik', () => {
    const b = buatDataContoh(sekarang)
    expect(b.transaksi.map((t) => t.total)).toEqual(a.transaksi.map((t) => t.total))
  })

  it('14 hari lalu + hari ini', () => {
    expect(a.shift).toHaveLength(15)
    expect(a.shift.filter((s) => !s.ditutupPada)).toHaveLength(1)
    for (const s of a.shift.filter((x) => x.ditutupPada)) {
      const n = a.transaksi.filter((t) => t.shiftId === s.id).length
      expect(n).toBeGreaterThanOrEqual(45)
      expect(n).toBeLessThanOrEqual(65)
      expect(Math.abs(s.selisih! % 1000)).toBe(0)
      expect(s.selisih!).toBeGreaterThanOrEqual(-10_000)
      expect(s.selisih!).toBeLessThanOrEqual(5_000)
    }
  })

  it('hari ini sesuai mockup', () => {
    const hari = a.transaksi.filter((t) => t.tanggal === '2026-12-22')
    expect(hari.map((t) => t.nomor)).toEqual([10, 11, 12, 13, 14])
    expect(hari.filter((t) => t.status === 'lunas').reduce((x, t) => x + t.total, 0)).toBe(307_000)
    const terbuka = a.tagihan.filter((t) => t.status === 'terbuka')
    expect(terbuka.reduce((x, t) => x + hitungTagihan(t).total, 0)).toBe(283_000)
    const m3 = terbuka.find((t) => t.meja === 3)!
    expect(hitungTagihan(m3).total).toBe(151_000)
  })

  it('laporan semua hari puncak jam 12', () => {
    const l = buatLaporan(a.transaksi, a.kas)
    expect(l.jamTeramai).toBe(12)
    expect(l.terlaris[0].slug).toBe('bakso-urat')
  })
})
