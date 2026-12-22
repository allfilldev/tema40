/** Tipe data (PRD 7.3). Semua uang bilangan bulat rupiah, waktu epoch ms. */
export type Mode = 'makan' | 'bungkus'

export interface Baris {
  id: string
  slug: string
  nama: string
  harga: number
  qty: number
  /** snapshot kategori agar struk lama tetap benar */
  porsi: boolean
  mi?: string
  kuah?: string
  catatan: string[]
  catatanLain?: string
}

export interface Koreksi {
  barisId: string
  qty: number
  alasan: string
  pada: number
}

export interface Ronde {
  no: number
  dibuatPada: number
  baris: Baris[]
  koreksi: Koreksi[]
}

export interface Batal {
  alasan: string
  catatan?: string
  uangDikembalikan?: boolean
  pada: number
}

export type JenisTagihan = 'meja' | 'atasNama' | 'bungkus'

export interface Tagihan {
  id: string
  jenis: JenisTagihan
  meja?: number
  atasNama?: string
  mode: Mode
  ronde: Ronde[]
  dibukaPada: number
  status: 'terbuka' | 'lunas' | 'dibatalkan'
  batal?: Batal
  transaksiId?: string
}

export type Metode = 'tunai' | 'qris' | 'campur'

export interface Pembayaran {
  metode: Metode
  bagianTunai: number
  bagianQris: number
  rincianUang: number[]
  diterima: number
  kembalian: number
}

export interface Transaksi {
  id: string
  nomor: number
  tanggal: string
  shiftId: string
  kasir: string
  tagihanId: string
  label: string
  mode: Mode
  baris: Baris[]
  porsi: number
  subtotal: number
  biayaBungkus: number
  pajak: number
  total: number
  bayar: Pembayaran
  lunasPada: number
  status: 'lunas' | 'dibatalkan'
  batal?: Batal
}

export interface Kas {
  id: string
  nomor: number
  tanggal: string
  shiftId: string
  jenis: 'masuk' | 'keluar'
  nominal: number
  keterangan: string
  pada: number
  status: 'aktif' | 'dibatalkan'
  batal?: Batal
}

export interface HitungLaci {
  mode: 'pecahan' | 'total'
  pecahan?: Record<string, number>
  koin?: number
  total: number
}

export interface Shift {
  id: string
  nomor: number
  tanggal: string
  kasir: string
  modalAwal: number
  dibukaPada: number
  ditutupPada?: number
  hitung?: HitungLaci
  seharusnya?: number
  selisih?: number
  catatanSelisih?: string
}

export interface MenuStatus {
  slug: string
  habis: boolean
  sejak: number
}

export interface Pengaturan {
  cetakOtomatis: boolean
  cetakTiketDapur: boolean
  kunciOtomatis: boolean
  getar: boolean
}

export const PENGATURAN_BAWAAN: Pengaturan = {
  cetakOtomatis: false,
  cetakTiketDapur: true,
  kunciOtomatis: true,
  getar: true,
}

export interface Draft {
  mode: Mode
  meja: number | null
  baris: Baris[]
}

export interface Meta {
  kunci: string
  nilai: unknown
}
