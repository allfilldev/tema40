/** Menu, kategori, pilihan (PRD 7.1, 7.2). Urutan array = urutan ubin. */
export type Kategori = 'bakso' | 'mi' | 'tambahan' | 'minuman'

export interface Menu {
  slug: string
  nama: string
  harga: number
  kategori: Kategori
  porsi: boolean
  gambar: string
}

export interface KategoriInfo {
  id: Kategori
  nama: string
  pilihan?: { mi?: readonly string[]; kuah?: readonly string[] }
  bawaan?: { mi?: string; kuah?: string }
}

export const kategori: KategoriInfo[] = [
  {
    id: 'bakso',
    nama: 'Bakso',
    pilihan: { mi: ['Kuning', 'Bihun', 'Campur', 'Tanpa mi'], kuah: ['Campur', 'Pisah'] },
    bawaan: { mi: 'Campur', kuah: 'Campur' },
  },
  { id: 'mi', nama: 'Mi Ayam', pilihan: { kuah: ['Campur', 'Pisah'] }, bawaan: { kuah: 'Pisah' } },
  { id: 'tambahan', nama: 'Tambahan' },
  { id: 'minuman', nama: 'Minuman' },
]

export const chipCatatan = [
  'Tanpa seledri',
  'Tanpa bawang goreng',
  'Sambal pisah',
  'Tanpa sawi',
  'Kuah banyak',
  'Tidak pedas',
] as const

export const BATAS_CATATAN_LAIN = 60

const m = (slug: string, nama: string, kategori: Kategori, harga: number): Menu => ({
  slug,
  nama,
  kategori,
  harga,
  porsi: kategori === 'bakso' || kategori === 'mi',
  gambar: `/images/menu/${slug}.webp`,
})

export const menu: Menu[] = [
  m('bakso-halus', 'Bakso Halus', 'bakso', 15_000),
  m('bakso-urat', 'Bakso Urat', 'bakso', 18_000),
  m('bakso-campur', 'Bakso Campur', 'bakso', 20_000),
  m('bakso-telur', 'Bakso Telur', 'bakso', 20_000),
  m('bakso-beranak', 'Bakso Beranak', 'bakso', 25_000),
  m('bakso-mercon', 'Bakso Mercon', 'bakso', 22_000),
  m('mi-ayam', 'Mi Ayam', 'mi', 13_000),
  m('mi-ayam-bakso', 'Mi Ayam Bakso', 'mi', 18_000),
  m('mi-ayam-pangsit', 'Mi Ayam Pangsit', 'mi', 16_000),
  m('mi-ayam-ceker', 'Mi Ayam Ceker', 'mi', 17_000),
  m('mi-ayam-komplit', 'Mi Ayam Komplit', 'mi', 22_000),
  m('tambah-bakso-halus', 'Bakso halus 1 butir', 'tambahan', 2_500),
  m('tambah-bakso-urat', 'Bakso urat 1 butir', 'tambahan', 3_500),
  m('tahu-bakso', 'Tahu bakso', 'tambahan', 3_000),
  m('pangsit-goreng', 'Pangsit goreng', 'tambahan', 2_000),
  m('ceker', 'Ceker', 'tambahan', 3_000),
  m('telur-rebus', 'Telur rebus', 'tambahan', 4_000),
  m('kerupuk', 'Kerupuk', 'tambahan', 2_000),
  m('es-teh', 'Es Teh', 'minuman', 5_000),
  m('teh-hangat', 'Teh Hangat', 'minuman', 4_000),
  m('es-jeruk', 'Es Jeruk', 'minuman', 7_000),
  m('jeruk-hangat', 'Jeruk Hangat', 'minuman', 6_000),
  m('air-mineral', 'Air Mineral', 'minuman', 4_000),
  m('es-teh-jumbo', 'Es Teh Jumbo', 'minuman', 7_000),
]

const peta = new Map(menu.map((x) => [x.slug, x]))
export function menuBySlug(slug: string): Menu | undefined {
  return peta.get(slug)
}
export function kategoriOf(k: Kategori): KategoriInfo {
  return kategori.find((x) => x.id === k)!
}
