const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export const MINUS = '−'

/** 138000 → "138.000" (minus memakai U+2212). */
export function nf(n: number): string {
  const s = fmt.format(Math.abs(Math.round(n)))
  return n < 0 ? MINUS + s : s
}

/** 138000 → "Rp138.000", −5000 → "−Rp5.000" (PRD 6). */
export function rp(n: number): string {
  const s = `Rp${fmt.format(Math.abs(Math.round(n)))}`
  return n < 0 ? MINUS + s : s
}

/** 50000 → "50rb" untuk tombol uang. */
export function rb(n: number): string {
  return n % 1000 === 0 ? `${n / 1000}rb` : nf(n)
}
