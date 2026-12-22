/** Pilihan bawaan per kategori dan ringkasan pilihan (PRD 2.4, 4.4). */
import { kategoriOf, menuBySlug, type Menu } from '@/content/menu'
import type { Baris } from './tipe'

export function pilihanBawaan(m: Menu): { mi?: string; kuah?: string } {
  const k = kategoriOf(m.kategori)
  return { ...(k.bawaan ?? {}) }
}

export function punyaPilihan(slug: string): { mi: boolean; kuah: boolean } {
  const m = menuBySlug(slug)
  const p = m ? kategoriOf(m.kategori).pilihan : undefined
  return { mi: !!p?.mi, kuah: !!p?.kuah }
}

/** "mi campur, kuah campur, tanpa seledri" */
export function ringkasPilihan(b: Pick<Baris, 'mi' | 'kuah' | 'catatan' | 'catatanLain'>): string {
  const a: string[] = []
  if (b.mi) a.push(b.mi === 'Tanpa mi' ? 'tanpa mi' : `mi ${b.mi.toLowerCase()}`)
  if (b.kuah) a.push(`kuah ${b.kuah.toLowerCase()}`)
  for (const c of b.catatan) a.push(c.toLowerCase())
  if (b.catatanLain?.trim()) a.push(b.catatanLain.trim())
  return a.join(', ')
}
