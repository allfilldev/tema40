/** State UI sementara (PRD 3.1): keranjang aktif, sheet, toast, mode atur, antrian simpan. */
'use client'
import { create } from 'zustand'
import type { Urungkan } from '@/lib/keranjang'
import type { Baris, Draft, Mode, Tagihan } from '@/lib/tipe'

export interface Toast {
  id: number
  teks: string
  urungkan?: () => void
}

export interface AntrianItem {
  label: string
  jalankan: () => Promise<void>
}

export type StatusSimpan = 'cek' | 'ok' | 'diblokir' | 'tanpaSimpan'

interface UiState {
  // keranjang aktif
  mode: Mode
  meja: number | null
  baris: Baris[]
  draftSiap: boolean
  setKeranjang: (k: Partial<Draft>) => void
  muatDraft: (d: Draft | null) => void
  kosongkan: () => void

  // sheet detail
  detailId: string | null
  bukaDetail: (id: string | null) => void

  // toast
  toast: Toast | null
  tampilToast: (teks: string, urungkan?: () => void) => void
  tutupToast: () => void

  // atur habis
  atur: boolean
  setAtur: (v: boolean) => void

  // penyimpanan
  statusSimpan: StatusSimpan
  setStatusSimpan: (s: StatusSimpan) => void
  antrianSimpan: AntrianItem[]
  tambahAntrian: (a: AntrianItem) => void
  kosongkanAntrian: () => void
  /** tagihan yang gagal ditulis karena penyimpanan penuh, ditahan di memori */
  tertahan: Record<string, Tagihan>
  tahanTagihan: (t: Tagihan) => void

  // kunci otomatis ditahan (Bayar menunggu, overlay Lunas)
  tahanKunci: number
  setTahanKunci: (delta: number) => void

  urungkanTerakhir: Urungkan | null
}

let nomorToast = 0

export const useUi = create<UiState>((set) => ({
  mode: 'makan',
  meja: null,
  baris: [],
  draftSiap: false,
  setKeranjang: (k) => set((s) => ({ ...s, ...k })),
  muatDraft: (d) =>
    set(d ? { mode: d.mode, meja: d.meja, baris: d.baris, draftSiap: true } : { draftSiap: true }),
  kosongkan: () => set({ baris: [], detailId: null }),

  detailId: null,
  bukaDetail: (id) => set({ detailId: id }),

  toast: null,
  tampilToast: (teks, urungkan) => set({ toast: { id: ++nomorToast, teks, urungkan } }),
  tutupToast: () => set({ toast: null }),

  atur: false,
  setAtur: (v) => set({ atur: v }),

  statusSimpan: 'cek',
  setStatusSimpan: (s) => set({ statusSimpan: s }),
  antrianSimpan: [],
  tambahAntrian: (a) => set((s) => ({ antrianSimpan: [...s.antrianSimpan, a] })),
  kosongkanAntrian: () => set({ antrianSimpan: [] }),
  tertahan: {},
  tahanTagihan: (t) => set((s) => ({ tertahan: { ...s.tertahan, [t.id]: t } })),

  tahanKunci: 0,
  setTahanKunci: (delta) => set((s) => ({ tahanKunci: Math.max(0, s.tahanKunci + delta) })),

  urungkanTerakhir: null,
}))
