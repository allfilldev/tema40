'use client'
import { warung } from '@/content/warung'
import { cx } from '@/lib/cx'

/** Grid meja 4 × 2 (PRD 4.3). Meja dengan tagihan belum bayar berlatar kuning. */
export function PilihMeja({
  meja,
  sibuk,
  onPilih,
  gelap = true,
  kolom = 4,
}: {
  meja: number | null
  sibuk: Set<number>
  onPilih: (n: number) => void
  gelap?: boolean
  kolom?: number
}) {
  const daftar = Array.from({ length: warung.meja }, (_, i) => i + 1)
  return (
    <div role="radiogroup" aria-label="Pilih meja" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${kolom}, minmax(0,1fr))` }}>
      {daftar.map((n) => {
        const on = meja === n
        const s = sibuk.has(n)
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`Meja ${n}${s ? ', belum bayar' : ''}`}
            onClick={() => onPilih(n)}
            className={cx(
              'tn h-12 rounded-[10px] border-[1.5px] text-[17px] font-extrabold',
              on
                ? gelap
                  ? 'border-white bg-white text-tinta'
                  : 'border-tinta bg-tinta text-white'
                : s
                  ? 'border-belum-garis bg-belum-tint text-belum'
                  : gelap
                    ? 'border-garis-gelap-2 bg-transparent text-white'
                    : 'border-garis-input bg-white text-tinta',
            )}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}
