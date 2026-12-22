/** Aturan hitung (PRD 6). Semua bilangan bulat rupiah. */
import { warung } from '@/content/warung'
import type { Baris, Mode, Ronde, Tagihan } from './tipe'

export interface AturanHarga {
  biayaBungkus: number
  pajak: { nyala: boolean; persen: number }
}

export const ATURAN_BAWAAN: AturanHarga = { biayaBungkus: warung.biayaBungkus, pajak: warung.pajak }

export function round100(n: number): number {
  return Math.round(n / 100) * 100
}

/** Baris ronde setelah koreksi diterapkan; baris qty 0 dibuang. */
export function barisEfektifRonde(r: Ronde): Baris[] {
  const kurang = new Map<string, number>()
  for (const k of r.koreksi) kurang.set(k.barisId, (kurang.get(k.barisId) ?? 0) + k.qty)
  return r.baris
    .map((b) => ({ ...b, qty: b.qty - (kurang.get(b.id) ?? 0) }))
    .filter((b) => b.qty > 0)
}

/** Semua baris dari semua ronde, setelah koreksi. */
export function barisEfektif(ronde: Ronde[]): Baris[] {
  return ronde.flatMap(barisEfektifRonde)
}

export function subtotal(baris: Baris[]): number {
  return baris.reduce((a, b) => a + b.harga * b.qty, 0)
}

export function porsi(baris: Baris[]): number {
  return baris.reduce((a, b) => a + (b.porsi ? b.qty : 0), 0)
}

export function jumlahItem(baris: Baris[]): number {
  return baris.reduce((a, b) => a + b.qty, 0)
}

export function biayaBungkus(mode: Mode, porsiBungkus: number, aturan = ATURAN_BAWAAN): number {
  return mode === 'bungkus' ? porsiBungkus * aturan.biayaBungkus : 0
}

export function pajak(dasar: number, aturan = ATURAN_BAWAAN): number {
  return aturan.pajak.nyala ? round100((dasar * aturan.pajak.persen) / 100) : 0
}

export interface Rincian {
  subtotal: number
  porsi: number
  item: number
  biayaBungkus: number
  pajak: number
  total: number
}

export function hitungBaris(baris: Baris[], mode: Mode, aturan = ATURAN_BAWAAN): Rincian {
  const s = subtotal(baris)
  const p = porsi(baris)
  const bb = biayaBungkus(mode, p, aturan)
  const pj = pajak(s + bb, aturan)
  return { subtotal: s, porsi: p, item: jumlahItem(baris), biayaBungkus: bb, pajak: pj, total: s + bb + pj }
}

export function hitungTagihan(t: Pick<Tagihan, 'ronde' | 'mode'>, aturan = ATURAN_BAWAAN): Rincian {
  return hitungBaris(barisEfektif(t.ronde), t.mode, aturan)
}

// ---- tunai ----

/** Tombol uang selalu menambah. */
export function tambahUang(rincian: number[], n: number): number[] {
  return n > 0 ? [...rincian, n] : rincian
}

/** Uang pas mengganti isi sebelumnya. */
export function uangPas(bagianTunai: number): number[] {
  return [bagianTunai]
}

export function diterima(rincian: number[]): number {
  return rincian.reduce((a, b) => a + b, 0)
}

export function kembalian(rincian: number[], bagianTunai: number): number {
  return Math.max(0, diterima(rincian) - bagianTunai)
}

export function bisaSelesai(rincian: number[], bagianTunai: number): boolean {
  return diterima(rincian) >= bagianTunai
}

// ---- campur ----

export function bagianQrisValid(total: number, bagianQris: number): boolean {
  return Number.isInteger(bagianQris) && bagianQris >= 1 && bagianQris < total
}

export function bagianTunaiCampur(total: number, bagianQris: number): number {
  return total - bagianQris
}
