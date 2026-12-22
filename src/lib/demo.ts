/** Data contoh 14 hari, RNG ber-seed tetap (PRD 4.18). */
import { menuBySlug } from '@/content/menu'
import { warung } from '@/content/warung'
import { hitungBaris } from './hitung'
import { barisBaru, gabungSama } from './keranjang'
import { epochWIB, geserTanggal, tanggalWIB } from './nomor'
import { hitungLaci } from './shift'
import type { Baris, Kas, MenuStatus, Meta, Metode, Mode, Pembayaran, Shift, Tagihan, Transaksi } from './tipe'

export const SEED = 18122026

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Rng = () => number

function pilihBobot<T>(rng: Rng, daftar: [T, number][]): T {
  const total = daftar.reduce((a, [, w]) => a + w, 0)
  let r = rng() * total
  for (const [v, w] of daftar) {
    r -= w
    if (r < 0) return v
  }
  return daftar[daftar.length - 1][0]
}

function antara(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

const MENU_PORSI: [string, number][] = [
  ['bakso-urat', 22], ['mi-ayam', 17], ['bakso-campur', 14], ['mi-ayam-bakso', 12], ['bakso-halus', 10],
  ['bakso-telur', 5], ['bakso-mercon', 5], ['bakso-beranak', 3], ['mi-ayam-pangsit', 5], ['mi-ayam-ceker', 4], ['mi-ayam-komplit', 3],
]
const MINUMAN: [string, number][] = [
  ['es-teh', 40], ['teh-hangat', 14], ['es-jeruk', 15], ['jeruk-hangat', 7], ['air-mineral', 10], ['es-teh-jumbo', 12],
]
const TAMBAHAN: [string, number][] = [
  ['kerupuk', 30], ['tahu-bakso', 20], ['pangsit-goreng', 15], ['tambah-bakso-urat', 12], ['tambah-bakso-halus', 8], ['ceker', 8], ['telur-rebus', 7],
]

function baris(slug: string, qty: number, ubah: Partial<Baris> = {}, id?: string): Baris {
  const b = barisBaru(menuBySlug(slug)!, qty)
  return { ...b, ...ubah, id: id ?? b.id }
}

function acakPesanan(rng: Rng, mode: Mode, idBaris: () => string): Baris[] {
  const hasil: Baris[] = []
  const jml = pilihBobot(rng, [[1, 35], [2, 35], [3, 14], [4, 10], [5, 4], [6, 2]])
  for (let i = 0; i < jml; i++) {
    const b = baris(pilihBobot(rng, MENU_PORSI), 1, {}, idBaris())
    if (b.mi && rng() < 0.2) b.mi = pilihBobot(rng, [['Kuning', 2], ['Bihun', 2], ['Tanpa mi', 1]])
    if (b.kuah && rng() < 0.2) b.kuah = b.kuah === 'Campur' ? 'Pisah' : 'Campur'
    if (rng() < 0.15) b.catatan = [pilihBobot(rng, [['Tanpa seledri', 3], ['Sambal pisah', 3], ['Tidak pedas', 2], ['Tanpa bawang goreng', 2]])]
    hasil.push(b)
  }
  const peluangMinum = mode === 'makan' ? 0.8 : 0.25
  for (let i = 0; i < jml; i++) if (rng() < peluangMinum) hasil.push(baris(pilihBobot(rng, MINUMAN), 1, {}, idBaris()))
  if (rng() < 0.3) hasil.push(baris(pilihBobot(rng, TAMBAHAN), antara(rng, 1, 2), {}, idBaris()))
  return gabungSama(hasil)
}

/** Uang yang diserahkan pelanggan untuk sejumlah tunai. */
function rincianUang(rng: Rng, tunai: number): number[] {
  if (tunai <= 0) return []
  if (rng() < 0.25) return [tunai]
  for (const n of [10_000, 20_000, 50_000, 100_000]) if (n >= tunai) return [n]
  const sisa = tunai - 100_000
  return [100_000, ...rincianUang(() => 0.9, sisa)]
}

function bayar(rng: Rng, metode: Metode, total: number): Pembayaran {
  if (metode === 'qris') return { metode, bagianTunai: 0, bagianQris: total, rincianUang: [], diterima: 0, kembalian: 0 }
  let bagianQris = 0
  if (metode === 'campur') bagianQris = Math.max(1_000, Math.floor((total * 0.6) / 10_000) * 10_000)
  if (bagianQris >= total) bagianQris = total - 1_000
  const bagianTunai = total - bagianQris
  const rincian = rincianUang(rng, bagianTunai)
  const diterima = rincian.reduce((a, b) => a + b, 0)
  return { metode, bagianTunai, bagianQris, rincianUang: rincian, diterima, kembalian: diterima - bagianTunai }
}

export interface DataContoh {
  shift: Shift[]
  tagihan: Tagihan[]
  transaksi: Transaksi[]
  kas: Kas[]
  menuStatus: MenuStatus[]
  meta: Meta[]
}

const BOBOT_JAM_TETAP: Record<number, number> = { 10: 4, 11: 15, 12: 30, 13: 20, 14: 7 }

export function buatDataContoh(sekarang = Date.now()): DataContoh {
  const rng = mulberry32(SEED)
  let n = 0
  const id = (p: string) => `demo-${p}${++n}`
  const hariIni = tanggalWIB(sekarang)
  const out: DataContoh = { shift: [], tagihan: [], transaksi: [], kas: [], menuStatus: [], meta: [] }
  let hariBatal = antara(rng, 1, 2)

  for (let h = 14; h >= 1; h--) {
    const tgl = geserTanggal(hariIni, -h)
    const shift: Shift = {
      id: id('s'),
      nomor: 1,
      tanggal: tgl,
      kasir: 'Rina',
      modalAwal: warung.modalBawaan,
      dibukaPada: epochWIB(tgl, 10, antara(rng, 0, 10)),
    }
    const bobotJam: [number, number][] = []
    for (let j = 10; j <= 20; j++) bobotJam.push([j, BOBOT_JAM_TETAP[j] ?? antara(rng, 4, 6)])

    const jumlah = antara(rng, 45, 65)
    const daftar: { pada: number; trx: Transaksi; tagihan: Tagihan }[] = []
    for (let i = 0; i < jumlah; i++) {
      const jam = pilihBobot(rng, bobotJam)
      const menit = jam === 10 ? antara(rng, 12, 59) : jam === 20 ? antara(rng, 0, 25) : antara(rng, 0, 59)
      const pada = epochWIB(tgl, jam, menit) + antara(rng, 0, 59) * 1000
      const mode: Mode = rng() < 0.3 ? 'bungkus' : 'makan'
      const isi = acakPesanan(rng, mode, () => id('b'))
      const r = hitungBaris(isi, mode)
      const metode = pilihBobot<Metode>(rng, [['tunai', 60], ['qris', 35], ['campur', 5]])
      const meja = mode === 'makan' ? antara(rng, 1, warung.meja) : undefined
      const tagihan: Tagihan = {
        id: id('t'),
        jenis: mode === 'makan' ? 'meja' : 'bungkus',
        meja,
        mode,
        ronde: [{ no: 1, dibuatPada: pada - antara(rng, 8, 30) * 60_000, baris: isi, koreksi: [] }],
        dibukaPada: pada - antara(rng, 8, 30) * 60_000,
        status: 'lunas',
      }
      const trx: Transaksi = {
        id: id('x'),
        nomor: 0,
        tanggal: tgl,
        shiftId: shift.id,
        kasir: 'Rina',
        tagihanId: tagihan.id,
        label: meja ? `Meja ${meja}` : 'Bungkus',
        mode,
        baris: isi,
        porsi: r.porsi,
        subtotal: r.subtotal,
        biayaBungkus: r.biayaBungkus,
        pajak: r.pajak,
        total: r.total,
        bayar: bayar(rng, metode, r.total),
        lunasPada: pada,
        status: 'lunas',
      }
      tagihan.transaksiId = trx.id
      daftar.push({ pada, trx, tagihan })
    }
    daftar.sort((a, b) => a.pada - b.pada)
    daftar.forEach((d, i) => (d.trx.nomor = i + 1))

    if (--hariBatal <= 0) {
      const d = daftar[antara(rng, 5, daftar.length - 5)]
      const alasan = pilihBobot(rng, [['Salah input', 3], ['Pelanggan batal', 2], ['Tercatat dua kali', 1]])
      d.trx.status = 'dibatalkan'
      d.trx.batal = { alasan, uangDikembalikan: d.trx.bayar.bagianTunai > 0, pada: d.pada + antara(rng, 2, 10) * 60_000 }
      hariBatal = antara(rng, 2, 3)
    }

    const kasHari: Kas[] = []
    const tambahKas = (jenis: 'masuk' | 'keluar', nominal: number, ket: string, jam: number, menit: number) =>
      kasHari.push({
        id: id('k'),
        nomor: kasHari.length + 1,
        tanggal: tgl,
        shiftId: shift.id,
        jenis,
        nominal,
        keterangan: ket,
        pada: epochWIB(tgl, jam, menit),
        status: 'aktif',
      })
    tambahKas('keluar', antara(rng, 20, 30) * 1_000, 'Es batu', 10, antara(rng, 20, 50))
    if (h % 3 === 0) tambahKas('keluar', antara(rng, 20, 25) * 1_000, 'Gas', 15, antara(rng, 0, 50))

    const trxHari = daftar.map((d) => d.trx)
    const laci = hitungLaci(shift.modalAwal, trxHari, kasHari)
    const sel = antara(rng, -10, 5) * 1_000 || 0
    shift.ditutupPada = epochWIB(tgl, 20, 30) + antara(rng, 0, 40) * 60_000
    shift.hitung = { mode: 'total', total: laci.seharusnya + sel }
    shift.seharusnya = laci.seharusnya
    shift.selisih = sel

    out.shift.push(shift)
    out.transaksi.push(...trxHari)
    out.tagihan.push(...daftar.map((d) => d.tagihan))
    out.kas.push(...kasHari)
  }

  // ---- hari ini (PRD 4.18) ----
  const t = (jam: number, menit: number) => epochWIB(hariIni, jam, menit)
  const shift: Shift = { id: id('s'), nomor: 1, tanggal: hariIni, kasir: 'Rina', modalAwal: 200_000, dibukaPada: t(10, 2) }
  out.shift.push(shift)

  const lunas = (
    nomor: number,
    pada: number,
    jenis: Tagihan['jenis'],
    meja: number | undefined,
    isi: Baris[],
    metode: Metode,
    bagianQris: number,
    rincian: number[],
  ) => {
    const mode: Mode = jenis === 'bungkus' ? 'bungkus' : 'makan'
    const r = hitungBaris(isi, mode)
    const bagianTunai = r.total - bagianQris
    const diterima = rincian.reduce((a, b) => a + b, 0)
    const tagihan: Tagihan = {
      id: id('t'), jenis, meja, mode, dibukaPada: pada - 20 * 60_000, status: 'lunas',
      ronde: [{ no: 1, dibuatPada: pada - 20 * 60_000, baris: isi, koreksi: [] }],
    }
    const trx: Transaksi = {
      id: id('x'), nomor, tanggal: hariIni, shiftId: shift.id, kasir: 'Rina', tagihanId: tagihan.id,
      label: meja ? `Meja ${meja}` : 'Bungkus', mode, baris: isi, porsi: r.porsi, subtotal: r.subtotal,
      biayaBungkus: r.biayaBungkus, pajak: r.pajak, total: r.total,
      bayar: { metode, bagianTunai, bagianQris, rincianUang: rincian, diterima, kembalian: Math.max(0, diterima - bagianTunai) },
      lunasPada: pada, status: 'lunas',
    }
    tagihan.transaksiId = trx.id
    out.tagihan.push(tagihan)
    out.transaksi.push(trx)
    return trx
  }
  const B = (slug: string, qty: number, ubah: Partial<Baris> = {}) => baris(slug, qty, ubah, id('b'))

  lunas(10, t(11, 40), 'meja', 1, [B('bakso-halus', 2), B('mi-ayam', 2), B('teh-hangat', 2)], 'tunai', 0, [50_000, 20_000])
  const t11 = lunas(11, t(11, 58), 'bungkus', undefined, [B('mi-ayam-ceker', 1), B('kerupuk', 1)], 'tunai', 0, [20_000])
  t11.status = 'dibatalkan'
  t11.batal = { alasan: 'Salah input', uangDikembalikan: true, pada: t(12, 0) }
  lunas(12, t(12, 11), 'meja', 5, [B('bakso-urat', 1), B('mi-ayam-pangsit', 1), B('es-jeruk', 1), B('es-teh', 1), B('kerupuk', 2)], 'qris', 50_000, [])
  lunas(13, t(12, 20), 'bungkus', undefined, [B('bakso-campur', 2)], 'tunai', 0, [50_000])
  lunas(14, t(12, 31), 'meja', 2,
    [B('mi-ayam-bakso', 2), B('es-teh', 6), B('bakso-urat', 4), B('tahu-bakso', 2), B('es-jeruk', 1)], 'campur', 100_000, [50_000, 10_000])

  const kasHariIni: Kas[] = [
    { id: id('k'), nomor: 1, tanggal: hariIni, shiftId: shift.id, jenis: 'masuk', nominal: 50_000, keterangan: 'Tambah receh', pada: t(10, 10), status: 'aktif' },
    { id: id('k'), nomor: 2, tanggal: hariIni, shiftId: shift.id, jenis: 'keluar', nominal: 25_000, keterangan: 'Es batu', pada: t(12, 5), status: 'aktif' },
  ]
  out.kas.push(...kasHariIni)

  const terbuka = (
    jenis: Tagihan['jenis'],
    meja: number | undefined,
    atasNama: string | undefined,
    ronde: { pada: number; isi: Baris[] }[],
  ): Tagihan => ({
    id: id('t'), jenis, meja, atasNama, mode: 'makan', status: 'terbuka', dibukaPada: ronde[0].pada,
    ronde: ronde.map((r, i) => ({ no: i + 1, dibuatPada: r.pada, baris: r.isi, koreksi: [] })),
  })
  out.tagihan.push(
    terbuka('meja', 3, undefined, [
      { pada: t(11, 48), isi: [B('mi-ayam-bakso', 2, { kuah: 'Pisah' }), B('es-teh', 6)] },
      { pada: t(12, 14), isi: [B('bakso-urat', 4), B('tahu-bakso', 2), B('es-jeruk', 1)] },
    ]),
    terbuka('meja', 5, undefined, [{ pada: t(12, 26), isi: [B('bakso-telur', 1), B('mi-ayam', 1), B('es-teh', 1), B('teh-hangat', 1), B('kerupuk', 1)] }]),
    terbuka('meja', 7, undefined, [{ pada: t(12, 35), isi: [B('bakso-campur', 2), B('teh-hangat', 2), B('kerupuk', 2)] }]),
    terbuka('atasNama', undefined, 'Bu Sari', [{ pada: t(12, 38), isi: [B('mi-ayam-bakso', 2)] }]),
  )

  out.menuStatus.push({ slug: 'bakso-beranak', habis: true, sejak: epochWIB(geserTanggal(hariIni, -1), 19, 30) })

  const delapanHari = sekarang - 8 * 86_400_000
  out.meta.push(
    { kunci: 'sesi', nilai: { dibuat: sekarang, contoh: true } },
    { kunci: 'versiData', nilai: 1 },
    { kunci: 'terakhirCadang', nilai: { pada: delapanHari, transaksi: out.transaksi.filter((x) => x.lunasPada < delapanHari).length } },
  )
  return out
}
