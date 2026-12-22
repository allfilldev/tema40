/** Status kunci layar di sessionStorage; tab baru selalu terkunci (PRD 3.4, 7.5). */
const KUNCI = 'pentol-terkunci'
const GAGAL = 'pentol-gagal-pin'

export function terkunci(): boolean {
  try {
    return sessionStorage.getItem(KUNCI) !== '0'
  } catch {
    return true
  }
}

export function bukaKunci() {
  try {
    sessionStorage.setItem(KUNCI, '0')
  } catch {}
}

export function kunciLayar() {
  try {
    sessionStorage.setItem(KUNCI, '1')
  } catch {}
}

export interface GagalPin {
  jumlah: number
  jedaSampai: number
}

export function bacaGagal(): GagalPin {
  try {
    return JSON.parse(sessionStorage.getItem(GAGAL) ?? '') as GagalPin
  } catch {
    return { jumlah: 0, jedaSampai: 0 }
  }
}

export function tulisGagal(g: GagalPin) {
  try {
    sessionStorage.setItem(GAGAL, JSON.stringify(g))
  } catch {}
}

export const MAKS_SALAH = 3
export const JEDA_MS = 30_000
