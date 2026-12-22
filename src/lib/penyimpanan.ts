/** Cek penyimpanan, mode tanpa simpan, persist, dan penanganan penuh (PRD 4.15). */
'use client'
import Dexie from 'dexie'
import { useUi } from '@/store/ui'
import { buatDb, db, gantiDb, type PentolDB } from './db'

const KUNCI_SIMULASI = 'pentol-simulasi-penuh'

/** Buka Dexie lalu tulis dan hapus kunci uji. */
export async function cekPenyimpanan(): Promise<boolean> {
  try {
    if (typeof indexedDB === 'undefined') return false
    const d = db()
    await d.open()
    await d.meta.put({ kunci: '__uji', nilai: Date.now() })
    await d.meta.delete('__uji')
    return true
  } catch {
    return false
  }
}

export async function pakaiTanpaSimpan(): Promise<void> {
  const fake = await import('fake-indexeddb')
  const d = buatDb({ indexedDB: fake.indexedDB, IDBKeyRange: fake.IDBKeyRange })
  await d.open()
  gantiDb(d)
  useUi.getState().setStatusSimpan('tanpaSimpan')
}

export async function cobaLagi(): Promise<boolean> {
  gantiDb(buatDb())
  const ok = await cekPenyimpanan()
  useUi.getState().setStatusSimpan(ok ? 'ok' : 'diblokir')
  return ok
}

// ---- simulasi penuh (flag dev ?simulasiPenuh=1) ----

export function bacaFlagSimulasi() {
  if (typeof window === 'undefined') return
  const v = new URLSearchParams(window.location.search).get('simulasiPenuh')
  if (v === '1') localStorage.setItem(KUNCI_SIMULASI, '1')
  if (v === '0') localStorage.removeItem(KUNCI_SIMULASI)
}

function simulasiPenuh(): boolean {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(KUNCI_SIMULASI) === '1'
  } catch {
    return false
  }
}

export function matikanSimulasiPenuh() {
  try {
    localStorage.removeItem(KUNCI_SIMULASI)
  } catch {}
}

export function isQuota(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false
  const err = e as { name?: string; inner?: { name?: string } }
  return (
    err.name === 'QuotaExceededError' ||
    err.inner?.name === 'QuotaExceededError' ||
    err.name === Dexie.errnames.QuotaExceeded
  )
}

/**
 * Bungkus setiap penulisan. Bila penyimpanan penuh, penulisan ditahan di antrian Zustand
 * dan pita Penuh tampil. Data yang sudah dihitung tetap dikembalikan ke pemanggil.
 */
export async function tulis(label: string, fn: (d: PentolDB) => Promise<unknown>): Promise<boolean> {
  const jalankan = async () => {
    if (simulasiPenuh()) {
      const e = new Error('Simulasi penyimpanan penuh')
      e.name = 'QuotaExceededError'
      throw e
    }
    await fn(db())
  }
  try {
    await jalankan()
    return true
  } catch (e) {
    if (isQuota(e)) {
      useUi.getState().tambahAntrian({ label, jalankan })
      return false
    }
    throw e
  }
}

/** Coba simpan ulang semua yang tertahan. */
export async function simpanUlang(): Promise<boolean> {
  const ui = useUi.getState()
  const antrian = ui.antrianSimpan
  ui.kosongkanAntrian()
  const sisa = []
  for (const a of antrian) {
    try {
      await a.jalankan()
    } catch (e) {
      if (isQuota(e)) sisa.push(a)
      else throw e
    }
  }
  for (const a of sisa) useUi.getState().tambahAntrian(a)
  if (!sisa.length) useUi.setState({ tertahan: {} })
  return sisa.length === 0
}

export async function mintaPersist(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persist) return null
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return null
  }
}

export async function infoPenyimpanan(): Promise<{ persisted: boolean | null; terpakaiMB: number | null }> {
  let persisted: boolean | null = null
  let terpakaiMB: number | null = null
  try {
    if (navigator.storage?.persisted) persisted = await navigator.storage.persisted()
    if (navigator.storage?.estimate) {
      const e = await navigator.storage.estimate()
      if (e.usage !== undefined) terpakaiMB = e.usage / (1024 * 1024)
    }
  } catch {}
  return { persisted, terpakaiMB }
}
