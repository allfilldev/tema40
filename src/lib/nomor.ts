/** Tanggal dan nomor harian di zona WIB (PRD 4.8, 7.3). */
const ZONA = 'Asia/Jakarta'

const fTanggal = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })
const fJam = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const fJamAngka = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: 'numeric', hourCycle: 'h23' })
const fPanjang = new Intl.DateTimeFormat('id-ID', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const fPanjangTanpaTahun = new Intl.DateTimeFormat('id-ID', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' })
const fPendek = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, day: '2-digit', month: '2-digit', year: '2-digit' })

/** epoch → "YYYY-MM-DD" WIB */
export function tanggalWIB(t: number): string {
  return fTanggal.format(new Date(t))
}

/** epoch → "10.02" */
export function jamWIB(t: number): string {
  return fJam.format(new Date(t)).replace(':', '.')
}

/** epoch → jam 0..23 WIB */
export function jamAngkaWIB(t: number): number {
  return Number(fJamAngka.format(new Date(t))) % 24
}

/** epoch → "Jumat, 18 Desember 2026" */
export function tanggalPanjang(t: number, denganTahun = true): string {
  return (denganTahun ? fPanjang : fPanjangTanpaTahun).format(new Date(t))
}

/** epoch → "18/12/26" */
export function tanggalPendek(t: number): string {
  return fPendek.format(new Date(t))
}

/** "YYYY-MM-DD" WIB + jam:menit → epoch */
export function epochWIB(tanggal: string, jam = 0, menit = 0): number {
  const [y, m, d] = tanggal.split('-').map(Number)
  return Date.UTC(y, m - 1, d, jam - 7, menit)
}

/** Geser tanggal "YYYY-MM-DD" sebanyak n hari. */
export function geserTanggal(tanggal: string, n: number): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

export function formatNomor(n: number): string {
  return `#${String(n).padStart(3, '0')}`
}

export function formatNomorKas(n: number): string {
  return `#K${n}`
}

/** Nomor berikutnya dari daftar nomor yang sudah ada di tanggal yang sama. */
export function nomorBerikut(ada: number[]): number {
  return ada.reduce((a, b) => Math.max(a, b), 0) + 1
}

/** Selisih menit antara dua epoch (dibulatkan ke bawah). */
export function menitAntara(a: number, b: number): number {
  return Math.max(0, Math.floor((b - a) / 60_000))
}
