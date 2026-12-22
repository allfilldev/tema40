import { describe, expect, it } from 'vitest'
import { bacaCadangan, csvTransaksi } from './cadangan'
import { buatDataContoh } from './demo'

describe('cadangan', () => {
  const data = buatDataContoh()
  const file = { aplikasi: 'pentol', versi: 1, dibuat: '2026-12-22T13:00:00+07:00', warung: 'Bakso Lestari', data }

  it('file cadangan lolos zod dan ringkasannya benar', () => {
    const r = bacaCadangan(JSON.stringify(file))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.ringkasan.transaksi).toBe(data.transaksi.length)
  })

  it('menolak versi lebih baru dan file bukan Pentol', () => {
    const r = bacaCadangan(JSON.stringify({ ...file, versi: 2 }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.pesan).toMatch(/lebih baru/)
    expect(bacaCadangan('{"a":1}').ok).toBe(false)
    expect(bacaCadangan('bukan json').ok).toBe(false)
  })

  it('CSV memakai BOM dan pemisah titik koma, tanpa titik ribuan', () => {
    const c = csvTransaksi(data.transaksi.slice(0, 2))
    expect(c.charCodeAt(0)).toBe(0xfeff)
    expect(c.split('\r\n')[0]).toContain('Tanggal;Jam;Nomor')
    expect(c).not.toMatch(/\d\.\d{3}/)
  })
})
