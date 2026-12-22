'use client'
import { useRef, type KeyboardEvent } from 'react'
import { cx } from '@/lib/cx'

interface Opsi<T extends string> {
  nilai: T
  label: string
  disabled?: boolean
}

/**
 * role=radiogroup (PRD 11).
 * gaya "pil": latar abu, terpilih putih (segmen mode, metode bayar).
 * gaya "kotak": tombol terpisah, terpilih marun-tint (pilihan mi/kuah).
 * gaya "gelap": di panel gelap.
 */
export function Segmented<T extends string>({
  label,
  opsi,
  nilai,
  onChange,
  gaya = 'pil',
  kolom,
  className,
  tinggi = 'h-12',
}: {
  label: string
  opsi: Opsi<T>[]
  nilai: T
  onChange: (v: T) => void
  gaya?: 'pil' | 'kotak' | 'gelap' | 'tinta'
  kolom?: number
  className?: string
  tinggi?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onKey = (e: KeyboardEvent) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const aktif = opsi.filter((o) => !o.disabled)
    const i = aktif.findIndex((o) => o.nilai === nilai)
    const arah = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
    const next = aktif[(i + arah + aktif.length) % aktif.length]
    onChange(next.nilai)
    requestAnimationFrame(() => ref.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus())
  }
  const wadah = {
    pil: 'gap-1 rounded-[14px] bg-segmen p-1',
    gelap: 'gap-1 rounded-[14px] bg-tinta-2 p-1',
    kotak: 'gap-2',
    tinta: 'gap-2',
  }[gaya]
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKey}
      className={cx('grid', wadah, className)}
      style={{ gridTemplateColumns: `repeat(${kolom ?? opsi.length}, minmax(0, 1fr))` }}
    >
      {opsi.map((o) => {
        const on = o.nilai === nilai
        const gayaTombol = {
          pil: on ? 'bg-white text-tinta' : 'bg-transparent text-teks-sekunder',
          gelap: on ? 'bg-white text-tinta' : 'bg-transparent text-teks-di-gelap',
          kotak: on
            ? 'bg-marun-tint text-marun border-2 border-marun'
            : 'bg-white text-tinta border-[1.5px] border-garis-input',
          tinta: on ? 'bg-tinta text-white border-[1.5px] border-tinta' : 'bg-white text-tinta border-[1.5px] border-garis-input',
        }[gaya]
        return (
          <button
            key={o.nilai}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={o.disabled}
            onClick={() => onChange(o.nilai)}
            className={cx(tinggi, 'rounded-[10px] px-2 text-[15px] font-bold transition-colors disabled:opacity-40', gaya === 'kotak' || gaya === 'tinta' ? 'rounded-xl' : '', gayaTombol)}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
