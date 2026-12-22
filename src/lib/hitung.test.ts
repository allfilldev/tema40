import { describe, expect, it } from 'vitest'
import { menuBySlug } from '@/content/menu'
import {
  bagianTunaiCampur,
  bisaSelesai,
  diterima,
  hitungBaris,
  hitungTagihan,
  kembalian,
  tambahUang,
  uangPas,
} from './hitung'
import { barisBaru, gabungSama, pisahSatu, tambahMenu, ubahBaris } from './keranjang'
import { dihitungPecahan, hitungLaci, labelSelisih, selisih } from './shift'
import type { Baris, Kas, Ronde, Transaksi } from './tipe'
import { rp } from './rupiah'

const M = (slug: string) => menuBySlug(slug)!
const b = (slug: string, qty: number): Baris => barisBaru(M(slug), qty)
const ronde = (no: number, baris: Baris[]): Ronde => ({ no, dibuatPada: 0, baris, koreksi: [] })

function trx(bagianTunai: number, status: 'lunas' | 'dibatalkan' = 'lunas', uangDikembalikan = false): Transaksi {
  return {
    id: 'x', nomor: 1, tanggal: '2026-12-18', shiftId: 's', kasir: 'Rina', tagihanId: 't', label: '', mode: 'makan',
    baris: [], porsi: 0, subtotal: bagianTunai, biayaBungkus: 0, pajak: 0, total: bagianTunai,
    bayar: { metode: 'tunai', bagianTunai, bagianQris: 0, rincianUang: [], diterima: bagianTunai, kembalian: 0 },
    lunasPada: 0, status, batal: status === 'dibatalkan' ? { alasan: 'Salah input', uangDikembalikan, pada: 0 } : undefined,
  }
}
function kas(jenis: 'masuk' | 'keluar', nominal: number): Kas {
  return { id: 'k', nomor: 1, tanggal: '', shiftId: 's', jenis, nominal, keterangan: '', pada: 0, status: 'aktif' }
}

describe('uji wajib PRD 6', () => {
  it('Bungkus S3', () => {
    const r = hitungBaris([b('bakso-campur', 2)], 'bungkus')
    expect(r.subtotal).toBe(40_000)
    expect(r.biayaBungkus).toBe(2_000)
    expect(r.total).toBe(42_000)
  })

  it('Tunai S8', () => {
    const rin = tambahUang([], 50_000)
    expect(diterima(rin)).toBe(50_000)
    expect(kembalian(rin, 42_000)).toBe(8_000)
    expect(bisaSelesai(rin, 42_000)).toBe(true)
  })

  it('Tombol menambah', () => {
    const rin = tambahUang(tambahUang([], 50_000), 10_000)
    expect(rin).toEqual([50_000, 10_000])
    expect(diterima(rin)).toBe(60_000)
  })

  it('Uang pas', () => {
    let rin = tambahUang([], 50_000)
    rin = uangPas(42_000)
    expect(rin).toEqual([42_000])
    expect(kembalian(rin, 42_000)).toBe(0)
  })

  it('Campur S10', () => {
    const tunai = bagianTunaiCampur(151_000, 100_000)
    expect(tunai).toBe(51_000)
    expect(kembalian([50_000, 10_000], tunai)).toBe(9_000)
  })

  it('Rombongan S6', () => {
    const r = hitungBaris([b('bakso-urat', 4), b('mi-ayam-bakso', 2), b('es-teh', 6)], 'makan')
    expect(r.total).toBe(138_000)
    expect(r.porsi).toBe(6)
  })

  it('Ronde 2 S7', () => {
    const r1 = ronde(1, [b('mi-ayam-bakso', 2), b('es-teh', 6), b('bakso-urat', 4)])
    const r2 = ronde(2, [b('tahu-bakso', 2), b('es-jeruk', 1)])
    expect(hitungTagihan({ ronde: [r1, r2], mode: 'makan' }).total).toBe(151_000)
  })

  it('Tutup shift S14', () => {
    const l = hitungLaci(200_000, [trx(1_245_000)], [kas('masuk', 50_000), kas('keluar', 45_000)])
    expect(l.seharusnya).toBe(1_450_000)
    const s = selisih(1_445_000, l.seharusnya)
    expect(s).toBe(-5_000)
    expect(labelSelisih(s)).toBe('Kurang')
    expect(rp(s)).toBe('−Rp5.000')
  })

  it('Batal tunai dikembalikan', () => {
    const l = hitungLaci(
      200_000,
      [trx(1_225_000), trx(20_000, 'dibatalkan', true)],
      [kas('masuk', 50_000), kas('keluar', 45_000)],
    )
    expect(l.seharusnya).toBe(1_430_000)
    // batal tanpa uang kembali: uang tetap di laci
    const l2 = hitungLaci(200_000, [trx(1_225_000), trx(20_000, 'dibatalkan', false)], [kas('masuk', 50_000), kas('keluar', 45_000)])
    expect(l2.seharusnya).toBe(1_450_000)
  })

  it('Gabung baris', () => {
    let k: Baris[] = []
    k = tambahMenu(k, M('bakso-urat')).baris
    k = tambahMenu(k, M('bakso-urat')).baris
    expect(k).toHaveLength(1)
    expect(k[0].qty).toBe(2)
  })

  it('Pisah 1 porsi', () => {
    const k = [b('bakso-urat', 4), b('es-teh', 1)]
    k[0] = { ...k[0], catatan: ['Tanpa seledri'] }
    const { baris, barisId } = pisahSatu(k, k[0].id)
    expect(baris).toHaveLength(3)
    expect(baris[0].qty).toBe(3)
    expect(baris[1].qty).toBe(1)
    expect(baris[1].id).toBe(barisId)
    expect(baris[1].slug).toBe('bakso-urat')
    expect(baris[1].mi).toBe(baris[0].mi)
    expect(baris[1].kuah).toBe(baris[0].kuah)
    expect(baris[1].catatan).toEqual(['Tanpa seledri'])
    expect(baris[2].slug).toBe('es-teh')
  })

  it('Pajak nyala 10%', () => {
    const r = hitungBaris([b('bakso-campur', 2)], 'makan', { biayaBungkus: 1_000, pajak: { nyala: true, persen: 10 } })
    expect(r.subtotal).toBe(40_000)
    // kasus PRD: subtotal 42.000 → pajak 4.200
    const r2 = hitungBaris([b('bakso-campur', 2)], 'bungkus', { biayaBungkus: 1_000, pajak: { nyala: true, persen: 10 } })
    expect(r2.pajak).toBe(4_200)
    expect(r2.total).toBe(46_200)
  })
})

describe('tambahan', () => {
  it('gabung setelah ubah pilihan', () => {
    const k = [b('bakso-urat', 3), b('bakso-urat', 1)]
    k[1] = { ...k[1], mi: 'Bihun' }
    const ubah = ubahBaris(k, k[1].id, { mi: 'Campur' })
    expect(gabungSama(ubah)).toHaveLength(1)
    expect(gabungSama(ubah)[0].qty).toBe(4)
  })

  it('koreksi ronde mengurangi subtotal', () => {
    const r1 = ronde(1, [b('es-teh', 6)])
    r1.koreksi.push({ barisId: r1.baris[0].id, qty: 2, alasan: 'Salah input', pada: 0 })
    expect(hitungTagihan({ ronde: [r1], mode: 'makan' }).total).toBe(20_000)
  })

  it('hitung per pecahan', () => {
    expect(dihitungPecahan({ '100000': 10, '50000': 4, '1000': 3 }, 2_000)).toBe(1_205_000)
  })
})
