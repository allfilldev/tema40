/** Ekspor dan impor cadangan JSON (PRD 7.4), ekspor CSV (PRD 4.13). */
import { z } from 'zod'
import { warung } from '@/content/warung'
import { db, TABEL, VERSI_DATA } from './db'
import { jamWIB, tanggalWIB } from './nomor'
import type { Kas, Transaksi } from './tipe'

// ---- skema ----

const zBatal = z.object({
  alasan: z.string(),
  catatan: z.string().optional(),
  uangDikembalikan: z.boolean().optional(),
  pada: z.number(),
})

const zBaris = z.object({
  id: z.string(),
  slug: z.string(),
  nama: z.string(),
  harga: z.number().int(),
  qty: z.number().int(),
  porsi: z.boolean(),
  mi: z.string().optional(),
  kuah: z.string().optional(),
  catatan: z.array(z.string()),
  catatanLain: z.string().optional(),
})

const zRonde = z.object({
  no: z.number().int(),
  dibuatPada: z.number(),
  baris: z.array(zBaris),
  koreksi: z.array(z.object({ barisId: z.string(), qty: z.number().int(), alasan: z.string(), pada: z.number() })),
})

const zTagihan = z.object({
  id: z.string(),
  jenis: z.enum(['meja', 'atasNama', 'bungkus']),
  meja: z.number().int().optional(),
  atasNama: z.string().optional(),
  mode: z.enum(['makan', 'bungkus']),
  ronde: z.array(zRonde),
  dibukaPada: z.number(),
  status: z.enum(['terbuka', 'lunas', 'dibatalkan']),
  batal: zBatal.optional(),
  transaksiId: z.string().optional(),
})

const zTransaksi = z.object({
  id: z.string(),
  nomor: z.number().int(),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  shiftId: z.string(),
  kasir: z.string(),
  tagihanId: z.string(),
  label: z.string(),
  mode: z.enum(['makan', 'bungkus']),
  baris: z.array(zBaris),
  porsi: z.number().int(),
  subtotal: z.number().int(),
  biayaBungkus: z.number().int(),
  pajak: z.number().int(),
  total: z.number().int(),
  bayar: z.object({
    metode: z.enum(['tunai', 'qris', 'campur']),
    bagianTunai: z.number().int(),
    bagianQris: z.number().int(),
    rincianUang: z.array(z.number().int()),
    diterima: z.number().int(),
    kembalian: z.number().int(),
  }),
  lunasPada: z.number(),
  status: z.enum(['lunas', 'dibatalkan']),
  batal: zBatal.optional(),
})

const zKas = z.object({
  id: z.string(),
  nomor: z.number().int(),
  tanggal: z.string(),
  shiftId: z.string(),
  jenis: z.enum(['masuk', 'keluar']),
  nominal: z.number().int(),
  keterangan: z.string(),
  pada: z.number(),
  status: z.enum(['aktif', 'dibatalkan']),
  batal: zBatal.optional(),
})

const zShift = z.object({
  id: z.string(),
  nomor: z.number().int(),
  tanggal: z.string(),
  kasir: z.string(),
  modalAwal: z.number().int(),
  dibukaPada: z.number(),
  ditutupPada: z.number().optional(),
  hitung: z
    .object({
      mode: z.enum(['pecahan', 'total']),
      pecahan: z.record(z.string(), z.number()).optional(),
      koin: z.number().optional(),
      total: z.number(),
    })
    .optional(),
  seharusnya: z.number().optional(),
  selisih: z.number().optional(),
  catatanSelisih: z.string().optional(),
})

export const zCadangan = z.object({
  aplikasi: z.literal('pentol'),
  versi: z.number().int(),
  dibuat: z.string(),
  warung: z.string(),
  data: z.object({
    shift: z.array(zShift),
    tagihan: z.array(zTagihan),
    transaksi: z.array(zTransaksi),
    kas: z.array(zKas),
    menuStatus: z.array(z.object({ slug: z.string(), habis: z.boolean(), sejak: z.number() })),
    meta: z.array(z.object({ kunci: z.string(), nilai: z.unknown() })),
  }),
})

export type Cadangan = z.infer<typeof zCadangan>

// ---- ekspor ----

function isoWIB(t: number): string {
  const d = new Date(t + 7 * 3_600_000)
  return d.toISOString().slice(0, 19) + '+07:00'
}

export async function buatCadangan(): Promise<Cadangan> {
  const d = db()
  const [shift, tagihan, transaksi, kas, menuStatus, meta] = await Promise.all([
    d.shift.toArray(),
    d.tagihan.toArray(),
    d.transaksi.toArray(),
    d.kas.toArray(),
    d.menuStatus.toArray(),
    d.meta.toArray(),
  ])
  return {
    aplikasi: 'pentol',
    versi: VERSI_DATA,
    dibuat: isoWIB(Date.now()),
    warung: warung.nama,
    data: { shift, tagihan, transaksi, kas, menuStatus, meta: meta.filter((m) => m.kunci !== 'draft') },
  }
}

export function unduhFile(nama: string, isi: string, mime: string) {
  const blob = new Blob([isi], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Unduh file cadangan, lalu catat meta.terakhirCadang. */
export async function unduhCadangan(): Promise<number> {
  const c = await buatCadangan()
  const sekarang = Date.now()
  unduhFile(`pentol-cadangan-${tanggalWIB(sekarang)}.json`, JSON.stringify(c), 'application/json')
  try {
    await db().meta.put({ kunci: 'terakhirCadang', nilai: { pada: sekarang, transaksi: c.data.transaksi.length } })
  } catch {}
  return c.data.transaksi.length
}

// ---- impor ----

export type HasilBaca =
  | { ok: true; cadangan: Cadangan; ringkasan: { dari: string | null; sampai: string | null; transaksi: number; shift: number } }
  | { ok: false; pesan: string }

export function bacaCadangan(teks: string): HasilBaca {
  let json: unknown
  try {
    json = JSON.parse(teks)
  } catch {
    return { ok: false, pesan: 'File ini bukan file cadangan Pentol (bukan JSON).' }
  }
  const v = (json as { versi?: unknown })?.versi
  if ((json as { aplikasi?: unknown })?.aplikasi !== 'pentol')
    return { ok: false, pesan: 'File ini bukan file cadangan Pentol.' }
  if (typeof v === 'number' && v > VERSI_DATA)
    return {
      ok: false,
      pesan: `File cadangan ini dibuat oleh versi Pentol yang lebih baru (versi data ${v}). Perbarui aplikasi dulu.`,
    }
  const hasil = zCadangan.safeParse(json)
  if (!hasil.success) return { ok: false, pesan: 'Isi file cadangan rusak atau tidak lengkap.' }
  const tgl = hasil.data.data.transaksi.map((t) => t.tanggal).sort()
  return {
    ok: true,
    cadangan: hasil.data,
    ringkasan: {
      dari: tgl[0] ?? null,
      sampai: tgl[tgl.length - 1] ?? null,
      transaksi: hasil.data.data.transaksi.length,
      shift: hasil.data.data.shift.length,
    },
  }
}

/** Ganti semua data dalam satu transaksi Dexie. */
export async function pulihkan(c: Cadangan) {
  const d = db()
  await d.transaction('rw', TABEL.map((t) => d[t]), async () => {
    for (const t of TABEL) await d[t].clear()
    await d.shift.bulkPut(c.data.shift)
    await d.tagihan.bulkPut(c.data.tagihan)
    await d.transaksi.bulkPut(c.data.transaksi)
    await d.kas.bulkPut(c.data.kas)
    await d.menuStatus.bulkPut(c.data.menuStatus)
    await d.meta.bulkPut(c.data.meta.filter((m) => m.kunci !== 'draft'))
  })
}

// ---- CSV ----

function sel(v: string | number): string {
  const s = String(v)
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function csv(baris: (string | number)[][]): string {
  return '﻿' + baris.map((r) => r.map(sel).join(';')).join('\r\n') + '\r\n'
}

const LABEL_METODE = { tunai: 'Tunai', qris: 'QRIS', campur: 'Campur' } as const

export function csvTransaksi(trx: Transaksi[], kas: Kas[] = []): string {
  const rows: (string | number)[][] = [
    ['Tanggal', 'Jam', 'Nomor', 'Keterangan', 'Metode', 'Subtotal', 'Biaya bungkus', 'Pajak', 'Total', 'Tunai', 'QRIS', 'Kembalian', 'Status', 'Alasan batal', 'Kasir'],
  ]
  const semua = [
    ...trx.map((t) => ({ pada: t.lunasPada, r: [
      t.tanggal, jamWIB(t.lunasPada), `#${String(t.nomor).padStart(3, '0')}`, t.label, LABEL_METODE[t.bayar.metode],
      t.subtotal, t.biayaBungkus, t.pajak, t.total, t.bayar.bagianTunai, t.bayar.bagianQris, t.bayar.kembalian,
      t.status === 'lunas' ? 'Lunas' : 'Dibatalkan', t.batal?.catatan ? `${t.batal.alasan}: ${t.batal.catatan}` : (t.batal?.alasan ?? ''), t.kasir,
    ] })),
    ...kas.map((k) => ({ pada: k.pada, r: [
      k.tanggal, jamWIB(k.pada), `#K${k.nomor}`, `Kas ${k.jenis} · ${k.keterangan}`, 'Kas',
      0, 0, 0, k.jenis === 'keluar' ? -k.nominal : k.nominal, 0, 0, 0,
      k.status === 'aktif' ? 'Kas' : 'Dibatalkan', k.batal?.alasan ?? '', '',
    ] })),
  ].sort((a, b) => a.pada - b.pada)
  return csv([...rows, ...semua.map((x) => x.r)])
}

export function csvItem(trx: Transaksi[]): string {
  const peta = new Map<string, { nama: string; qty: number; nilai: number }>()
  for (const t of trx) {
    if (t.status !== 'lunas') continue
    for (const b of t.baris) {
      const x = peta.get(b.slug) ?? { nama: b.nama, qty: 0, nilai: 0 }
      x.qty += b.qty
      x.nilai += b.qty * b.harga
      peta.set(b.slug, x)
    }
  }
  const rows = [...peta.values()].sort((a, b) => b.qty - a.qty).map((x) => [x.nama, x.qty, x.nilai])
  return csv([['Menu', 'Jumlah', 'Nilai'], ...rows])
}

export function unduhCsv(jenis: 'transaksi' | 'item', trx: Transaksi[], kas: Kas[] = []) {
  const tgl = tanggalWIB(Date.now())
  if (jenis === 'transaksi') unduhFile(`pentol-transaksi-${tgl}.csv`, csvTransaksi(trx, kas), 'text/csv;charset=utf-8')
  else unduhFile(`pentol-item-${tgl}.csv`, csvItem(trx), 'text/csv;charset=utf-8')
}
