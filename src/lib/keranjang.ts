/** Operasi keranjang murni (PRD 2.4, 4.3, 4.4). Semua fungsi mengembalikan array baru. */
import type { Menu } from '@/content/menu'
import { uid } from './id'
import { pilihanBawaan } from './pilihan'
import type { Baris } from './tipe'

export function barisBaru(m: Menu, qty = 1): Baris {
  return {
    id: uid('b'),
    slug: m.slug,
    nama: m.nama,
    harga: m.harga,
    qty,
    porsi: m.porsi,
    ...pilihanBawaan(m),
    catatan: [],
  }
}

function kunciCatatan(c: string[]): string {
  return [...c].sort().join('|')
}

/** Menu, pilihan, dan catatan sama → baris boleh digabung. */
export function samaBaris(a: Baris, b: Baris): boolean {
  return (
    a.slug === b.slug &&
    (a.mi ?? '') === (b.mi ?? '') &&
    (a.kuah ?? '') === (b.kuah ?? '') &&
    kunciCatatan(a.catatan) === kunciCatatan(b.catatan) &&
    (a.catatanLain ?? '').trim() === (b.catatanLain ?? '').trim()
  )
}

/** Ketuk ubin: tambah 1 porsi pilihan bawaan, gabung ke baris sama bila ada. */
export function tambahMenu(baris: Baris[], m: Menu): { baris: Baris[]; barisId: string } {
  const baru = barisBaru(m)
  const i = baris.findIndex((b) => samaBaris(b, baru))
  if (i >= 0) {
    const hasil = baris.slice()
    hasil[i] = { ...hasil[i], qty: hasil[i].qty + 1 }
    return { baris: hasil, barisId: hasil[i].id }
  }
  return { baris: [...baris, baru], barisId: baru.id }
}

export interface Urungkan {
  index: number
  baris: Baris
}

/** Hapus baris, kembalikan data untuk Urungkan. */
export function hapusBaris(baris: Baris[], id: string): { baris: Baris[]; urungkan: Urungkan | null } {
  const i = baris.findIndex((b) => b.id === id)
  if (i < 0) return { baris, urungkan: null }
  const hasil = baris.slice()
  const [b] = hasil.splice(i, 1)
  return { baris: hasil, urungkan: { index: i, baris: b } }
}

/** Kurangi 1; bila jadi 0 baris dihapus (dengan Urungkan). */
export function kurangiBaris(baris: Baris[], id: string): { baris: Baris[]; urungkan: Urungkan | null } {
  const i = baris.findIndex((b) => b.id === id)
  if (i < 0) return { baris, urungkan: null }
  if (baris[i].qty > 1) {
    const hasil = baris.slice()
    hasil[i] = { ...hasil[i], qty: hasil[i].qty - 1 }
    return { baris: hasil, urungkan: null }
  }
  return hapusBaris(baris, id)
}

export function ubahQty(baris: Baris[], id: string, qty: number): Baris[] {
  return baris.map((b) => (b.id === id ? { ...b, qty: Math.max(1, Math.min(99, qty)) } : b))
}

/** Kembalikan baris ke posisi semula. */
export function urungkan(baris: Baris[], u: Urungkan): Baris[] {
  const hasil = baris.slice()
  hasil.splice(Math.min(u.index, hasil.length), 0, u.baris)
  return hasil
}

/** Pisah 1 porsi: qty − 1, baris baru qty 1 tepat di bawahnya (PRD 4.4). */
export function pisahSatu(baris: Baris[], id: string): { baris: Baris[]; barisId: string } {
  const i = baris.findIndex((b) => b.id === id)
  if (i < 0 || baris[i].qty < 2) return { baris, barisId: id }
  const hasil = baris.slice()
  const asal = hasil[i]
  hasil[i] = { ...asal, qty: asal.qty - 1 }
  const baru: Baris = { ...asal, id: uid('b'), qty: 1, catatan: [...asal.catatan] }
  hasil.splice(i + 1, 0, baru)
  return { baris: hasil, barisId: baru.id }
}

/** Ubah isi satu baris (pilihan, catatan, qty). */
export function ubahBaris(baris: Baris[], id: string, ubah: Partial<Omit<Baris, 'id'>>): Baris[] {
  return baris.map((b) => (b.id === id ? { ...b, ...ubah } : b))
}

/**
 * Gabung baris yang sama setelah Simpan di sheet detail.
 * Baris yang id-nya `fokus` dipertahankan bila tergabung dengan baris lain; posisi baris pertama dipakai.
 */
export function gabungSama(baris: Baris[]): Baris[] {
  const hasil: Baris[] = []
  for (const b of baris) {
    const j = hasil.findIndex((x) => samaBaris(x, b))
    if (j >= 0) hasil[j] = { ...hasil[j], qty: hasil[j].qty + b.qty }
    else hasil.push(b)
  }
  return hasil
}

export function jumlahQty(baris: Baris[], slug?: string): number {
  return baris.reduce((a, b) => a + (slug === undefined || b.slug === slug ? b.qty : 0), 0)
}
