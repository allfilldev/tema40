/** Teks tetap, tagline, dan teks batas (PRD 9, storyboard bagian 8). */
export const teks = {
  judulSitus: 'Pentol · Kasir warung bakso',
  deskripsiLogin: 'Kasir Pentol. Catat pesanan, terima uang, tutup laci, semua dari tablet ini.',
  taglineBuka: ['Laci siap, kuah siap.', 'Kompor nyala, kasir siap.', 'Siap melayani jam makan siang.'],
  taglineTutup: ['Laci beres. Sampai besok.', 'Hari ini selesai. Terima kasih sudah melayani.'],
  keranjangKosong: 'Kuah sudah panas.',
  keranjangKosongSub: 'Ketuk menu untuk mulai. Ketuk baris pesanan untuk pilihan.',
  batas: {
    pin: 'PIN hanya mengunci layar di perangkat ini, bukan pengaman data.',
    qris: 'Minta pelanggan scan, lalu cek notifikasi masuk di HP Anda. Aplikasi ini tidak bisa mengecek pembayaran QRIS.',
    cetak:
      'Cetak memakai dialog cetak browser. Tidak terhubung langsung ke printer Bluetooth. Printer thermal Bluetooth biasanya butuh aplikasi layanan cetak di Android, hasilnya tergantung printer.',
    data: 'Data hanya tersimpan di browser perangkat ini.',
    dataLanjut:
      'Tidak ada sinkron ke perangkat lain dan tidak ada cadangan otomatis. Kalau data browser dihapus, transaksi ikut hilang.',
    habis: 'Status habis diatur manual, aplikasi ini tidak menghitung stok.',
    laporan: 'Dihitung dari data di perangkat ini.',
    kas: 'Kas masuk dan keluar ikut dihitung saat tutup shift, tidak masuk penjualan.',
    persistDitolak: 'Browser bisa menghapus data saat ruang perangkat menipis. Rajin cadangkan.',
  },
  batasAplikasi: [
    'Data hanya di browser tablet ini. Tidak ada sinkron ke perangkat lain.',
    'QRIS tidak dicek otomatis. Kasir mengecek notifikasi di HP sendiri.',
    'Cetak lewat dialog cetak browser, tanpa koneksi langsung ke printer Bluetooth.',
    'PIN hanya mengunci layar, bukan pengaman data.',
    'Stok tidak dihitung. Status habis diatur manual.',
  ],
} as const

export function acak<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
