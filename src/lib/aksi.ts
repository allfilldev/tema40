/** Semua perubahan data (PRD 4, 5). Tiap aksi menghitung objek dulu, lalu menulis lewat `tulis`. */
'use client'
import { warung } from '@/content/warung'
import { db, TABEL } from './db'
import { barisEfektif, hitungTagihan } from './hitung'
import { uid } from './id'
import { nomorBerikut, tanggalWIB } from './nomor'
import { useUi } from '@/store/ui'
import { mintaPersist, tulis } from './penyimpanan'
import type {
  Baris,
  Batal,
  Draft,
  HitungLaci,
  Kas,
  Mode,
  Pembayaran,
  Pengaturan,
  Ronde,
  Shift,
  Tagihan,
  Transaksi,
} from './tipe'
import { PENGATURAN_BAWAAN } from './tipe'

// ---- meta ----

export async function bacaMeta<T>(kunci: string): Promise<T | undefined> {
  const m = await db().meta.get(kunci)
  return m?.nilai as T | undefined
}

export async function tulisMeta(kunci: string, nilai: unknown) {
  return tulis(`meta ${kunci}`, (d) => d.meta.put({ kunci, nilai }))
}

export async function bacaPengaturan(): Promise<Pengaturan> {
  return { ...PENGATURAN_BAWAAN, ...((await bacaMeta<Partial<Pengaturan>>('pengaturan')) ?? {}) }
}

export async function ubahPengaturan(ubah: Partial<Pengaturan>) {
  const p = await bacaPengaturan()
  return tulisMeta('pengaturan', { ...p, ...ubah })
}

export async function simpanDraft(d: Draft) {
  try {
    await db().meta.put({ kunci: 'draft', nilai: d })
  } catch {
    // draft hanya cadangan keranjang; kegagalan tidak menghentikan kasir
  }
}

// ---- shift ----

export async function shiftTerbuka(): Promise<Shift | undefined> {
  const semua = await db().shift.orderBy('dibukaPada').reverse().toArray()
  return semua.find((s) => !s.ditutupPada)
}

export async function nomorShiftBerikut(sekarang = Date.now()): Promise<number> {
  const hari = await db().shift.where('tanggal').equals(tanggalWIB(sekarang)).toArray()
  return nomorBerikut(hari.map((s) => s.nomor))
}

export async function bukaShift(kasir: string, modalAwal: number): Promise<Shift> {
  const sekarang = Date.now()
  const shift: Shift = {
    id: uid('s'),
    nomor: await nomorShiftBerikut(sekarang),
    tanggal: tanggalWIB(sekarang),
    kasir,
    modalAwal,
    dibukaPada: sekarang,
  }
  await tulis('buka shift', (d) => d.shift.put(shift))
  if (!(await bacaMeta<boolean>('persistDiminta'))) {
    const hasil = await mintaPersist()
    await tulisMeta('persistDiminta', true)
    await tulisMeta('persist', hasil)
  }
  return shift
}

export async function tutupShift(
  id: string,
  data: { hitung: HitungLaci; seharusnya: number; selisih: number; catatanSelisih?: string },
) {
  const s = await db().shift.get(id)
  if (!s) return
  const baru: Shift = { ...s, ...data, ditutupPada: Date.now() }
  await tulis('tutup shift', (d) => d.shift.put(baru))
  return baru
}

// ---- menu habis ----

export async function toggleHabis(slug: string) {
  const ada = await db().menuStatus.get(slug)
  if (ada?.habis) await tulis('menu aktif', (d) => d.menuStatus.delete(slug))
  else await tulis('menu habis', (d) => d.menuStatus.put({ slug, habis: true, sejak: Date.now() }))
}

export async function aktifkanSemuaMenu() {
  await tulis('aktifkan menu', (d) => d.menuStatus.clear())
}

// ---- tagihan ----

/** Tulis tagihan; bila penuh, tahan di memori agar Bayar tetap bisa jalan (PRD 4.15). */
async function simpanTagihan(label: string, t: Tagihan) {
  const ok = await tulis(label, (d) => d.tagihan.put(t))
  if (!ok) useUi.getState().tahanTagihan(t)
  return ok
}

export async function ambilTagihan(id: string): Promise<Tagihan | undefined> {
  return useUi.getState().tertahan[id] ?? (await db().tagihan.get(id))
}

export async function tagihanTerbukaMeja(meja: number): Promise<Tagihan | undefined> {
  const t = await db().tagihan.where('meja').equals(meja).toArray()
  return t.find((x) => x.status === 'terbuka' && x.jenis === 'meja')
}

function rondeBaru(no: number, baris: Baris[]): Ronde {
  return { no, dibuatPada: Date.now(), baris: baris.map((b) => ({ ...b, catatan: [...b.catatan] })), koreksi: [] }
}

/** Simpan keranjang sebagai ronde baru di meja. Tagihan dibuat bila belum ada. */
export async function simpanKeMeja(meja: number, mode: Mode, baris: Baris[]): Promise<{ tagihan: Tagihan; ronde: Ronde }> {
  const ada = await tagihanTerbukaMeja(meja)
  const ronde = rondeBaru((ada?.ronde.length ?? 0) + 1, baris)
  const tagihan: Tagihan = ada
    ? { ...ada, ronde: [...ada.ronde, ronde] }
    : { id: uid('t'), jenis: 'meja', meja, mode, ronde: [ronde], dibukaPada: Date.now(), status: 'terbuka' }
  await simpanTagihan('simpan ke meja', tagihan)
  return { tagihan, ronde }
}

export async function simpanAtasNama(nama: string, mode: Mode, baris: Baris[], tagihanId?: string) {
  const ada = tagihanId ? await db().tagihan.get(tagihanId) : undefined
  const ronde = rondeBaru((ada?.ronde.length ?? 0) + 1, baris)
  const tagihan: Tagihan =
    ada && ada.status === 'terbuka'
      ? { ...ada, ronde: [...ada.ronde, ronde] }
      : { id: uid('t'), jenis: 'atasNama', atasNama: nama.trim().slice(0, 20), mode, ronde: [ronde], dibukaPada: Date.now(), status: 'terbuka' }
  await simpanTagihan('simpan atas nama', tagihan)
  return { tagihan, ronde }
}

/** Bungkus yang langsung dibayar: tagihan sementara satu ronde (PRD 5). */
export async function buatTagihanBungkus(baris: Baris[]): Promise<Tagihan> {
  const tagihan: Tagihan = {
    id: uid('t'),
    jenis: 'bungkus',
    mode: 'bungkus',
    ronde: [rondeBaru(1, baris)],
    dibukaPada: Date.now(),
    status: 'terbuka',
  }
  await simpanTagihan('tagihan bungkus', tagihan)
  return tagihan
}

/** Bayar dibatalkan untuk bungkus sementara: tagihan dihapus, isinya kembali ke keranjang. */
export async function kembalikanBungkus(id: string): Promise<Baris[] | null> {
  const t = await db().tagihan.get(id)
  if (!t || t.jenis !== 'bungkus' || t.status !== 'terbuka') return null
  await tulis('kembalikan bungkus', (d) => d.tagihan.delete(id))
  return barisEfektif(t.ronde)
}

export async function pindahMeja(id: string, meja: number) {
  const t = await db().tagihan.get(id)
  if (!t || t.status !== 'terbuka') return
  if (await tagihanTerbukaMeja(meja)) throw new Error(`Meja ${meja} sudah terisi.`)
  await tulis('pindah meja', (d) => d.tagihan.put({ ...t, jenis: 'meja', meja, atasNama: undefined }))
}

export async function kurangiItem(id: string, rondeNo: number, barisId: string, qty: number, alasan: string) {
  const t = await db().tagihan.get(id)
  if (!t || t.status !== 'terbuka') return
  const ronde = t.ronde.map((r) =>
    r.no === rondeNo ? { ...r, koreksi: [...r.koreksi, { barisId, qty, alasan, pada: Date.now() }] } : r,
  )
  await tulis('kurangi item', (d) => d.tagihan.put({ ...t, ronde }))
}

export async function batalTagihan(id: string, batal: Omit<Batal, 'pada'>) {
  const t = await db().tagihan.get(id)
  if (!t || t.status !== 'terbuka') return
  await tulis('batal tagihan', (d) => d.tagihan.put({ ...t, status: 'dibatalkan', batal: { ...batal, pada: Date.now() } }))
}

export function labelTagihan(t: Pick<Tagihan, 'jenis' | 'meja' | 'atasNama'>): string {
  if (t.jenis === 'meja') return `Meja ${t.meja}`
  if (t.jenis === 'atasNama') return `A.n. ${t.atasNama}`
  return 'Bungkus'
}

// ---- bayar ----

export async function bayarTagihan(tagihanId: string, bayar: Pembayaran): Promise<Transaksi> {
  const d0 = db()
  const t = await ambilTagihan(tagihanId)
  if (!t) throw new Error('Tagihan tidak ditemukan.')
  if (t.status !== 'terbuka') throw new Error('Tagihan ini sudah tidak terbuka.')
  const shift = await shiftTerbuka()
  if (!shift) throw new Error('Belum ada shift terbuka.')
  const sekarang = Date.now()
  const tanggal = tanggalWIB(sekarang)
  const hari = await d0.transaksi.where('tanggal').equals(tanggal).toArray()
  const r = hitungTagihan(t)
  const trx: Transaksi = {
    id: uid('x'),
    nomor: nomorBerikut(hari.map((x) => x.nomor)),
    tanggal,
    shiftId: shift.id,
    kasir: shift.kasir,
    tagihanId: t.id,
    label: labelTagihan(t),
    mode: t.mode,
    baris: barisEfektif(t.ronde),
    porsi: r.porsi,
    subtotal: r.subtotal,
    biayaBungkus: r.biayaBungkus,
    pajak: r.pajak,
    total: r.total,
    bayar,
    lunasPada: sekarang,
    status: 'lunas',
  }
  const tagihan: Tagihan = { ...t, status: 'lunas', transaksiId: trx.id }
  if (useUi.getState().tertahan[t.id]) useUi.getState().tahanTagihan(tagihan)
  await tulis('bayar', (d) =>
    d.transaction('rw', d.transaksi, d.tagihan, async () => {
      await d.transaksi.put(trx)
      await d.tagihan.put(tagihan)
    }),
  )
  return trx
}

export async function batalTransaksi(id: string, batal: Omit<Batal, 'pada'>) {
  const t = await db().transaksi.get(id)
  if (!t || t.status !== 'lunas') return
  await tulis('batal transaksi', (d) => d.transaksi.put({ ...t, status: 'dibatalkan', batal: { ...batal, pada: Date.now() } }))
}

// ---- kas ----

export async function catatKas(jenis: 'masuk' | 'keluar', nominal: number, keterangan: string): Promise<Kas> {
  const shift = await shiftTerbuka()
  if (!shift) throw new Error('Belum ada shift terbuka.')
  const sekarang = Date.now()
  const tanggal = tanggalWIB(sekarang)
  const hari = await db().kas.where('tanggal').equals(tanggal).toArray()
  const kas: Kas = {
    id: uid('k'),
    nomor: nomorBerikut(hari.map((k) => k.nomor)),
    tanggal,
    shiftId: shift.id,
    jenis,
    nominal,
    keterangan: keterangan.trim() || 'Lainnya',
    pada: sekarang,
    status: 'aktif',
  }
  await tulis('catat kas', (d) => d.kas.put(kas))
  return kas
}

export async function batalKas(id: string, batal: Omit<Batal, 'pada'>) {
  const k = await db().kas.get(id)
  if (!k || k.status !== 'aktif') return
  await tulis('batal kas', (d) => d.kas.put({ ...k, status: 'dibatalkan', batal: { ...batal, pada: Date.now() } }))
}

// ---- data ----

export const BATAS_DATA_LAMA_HARI = 90

/** Hapus transaksi, kas, shift ditutup, dan tagihan selesai yang lebih dari N hari. */
export async function hapusDataLama(hari = BATAS_DATA_LAMA_HARI): Promise<number> {
  const batas = Date.now() - hari * 86_400_000
  const tglBatas = tanggalWIB(batas)
  const d = db()
  let n = 0
  await d.transaction('rw', [d.transaksi, d.kas, d.shift, d.tagihan], async () => {
    n += await d.transaksi.where('tanggal').below(tglBatas).delete()
    n += await d.kas.where('tanggal').below(tglBatas).delete()
    n += await d.shift.filter((s) => !!s.ditutupPada && s.tanggal < tglBatas).delete()
    n += await d.tagihan.filter((t) => t.status !== 'terbuka' && t.dibukaPada < batas).delete()
  })
  return n
}

export async function resetSemua() {
  const d = db()
  await d.transaction('rw', TABEL.map((t) => d[t]), async () => {
    for (const t of TABEL) await d[t].clear()
  })
}

export async function mulaiSesi() {
  await tulisMeta('sesi', { dibuat: Date.now() })
  await tulisMeta('versiData', 1)
}

export { warung }

/** "Mulai dengan data contoh" (PRD 4.1, 4.18). */
export async function mulaiDenganContoh() {
  const { buatDataContoh } = await import('./demo')
  const c = buatDataContoh()
  const d = db()
  await tulis('data contoh', () =>
    d.transaction('rw', TABEL.map((t) => d[t]), async () => {
      for (const t of TABEL) await d[t].clear()
      await d.shift.bulkPut(c.shift)
      await d.tagihan.bulkPut(c.tagihan)
      await d.transaksi.bulkPut(c.transaksi)
      await d.kas.bulkPut(c.kas)
      await d.menuStatus.bulkPut(c.menuStatus)
      await d.meta.bulkPut(c.meta)
    }),
  )
}
