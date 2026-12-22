/** Data warung contoh (PRD 7.1). Bakso Lestari fiktif. Ganti isi file ini untuk warung sungguhan. */
export const warung = {
  nama: 'Bakso Lestari',
  alamat: 'Jl. Contoh No. 12, Semarang',
  telp: '0895-3264-22692',
  meja: 8,
  kasir: ['Rina', 'Pemilik'],
  modalBawaan: 200_000,
  tombolModal: [100_000, 200_000, 300_000],
  tombolUang: [10_000, 20_000, 50_000, 100_000],
  pecahan: [100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000],
  pin: '1234',
  /** per porsi, 0 = mati */
  biayaBungkus: 1_000,
  pajak: { nyala: false, persen: 10, label: 'PB1' },
  batasMenuTanpaTab: 28,
  kunciOtomatisMenit: 10,
  /** ganti dengan QRIS statis warung sungguhan */
  qris: '/qris-contoh.svg',
  penutupStruk: 'Terima kasih. Sampai ketemu lagi.',
  chipKas: ['Es batu', 'Gas', 'Plastik', 'Tambah receh'],
  alasanBatal: ['Salah input', 'Pelanggan batal', 'Tercatat dua kali', 'Lainnya'],
  alasanKoreksi: ['Salah input', 'Pelanggan batal', 'Lainnya'],
} as const

export type Warung = typeof warung
