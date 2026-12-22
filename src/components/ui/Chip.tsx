'use client'
import { cx } from '@/lib/cx'

/** Chip pilihan. `jenis="checkbox"` untuk catatan (boleh lebih dari satu), `radio` untuk pilih satu. */
export function Chip({
  label,
  aktif,
  onClick,
  jenis = 'checkbox',
  warna = 'marun',
  className,
}: {
  label: string
  aktif: boolean
  onClick: () => void
  jenis?: 'checkbox' | 'radio'
  warna?: 'marun' | 'tinta'
  className?: string
}) {
  return (
    <button
      type="button"
      role={jenis}
      aria-checked={aktif}
      onClick={onClick}
      className={cx(
        'h-12 rounded-full border-[1.5px] px-4 text-[15px] font-bold transition-colors',
        aktif
          ? warna === 'marun'
            ? 'border-marun bg-marun text-white'
            : 'border-tinta bg-tinta text-white'
          : 'border-garis-input bg-white text-tinta',
        className,
      )}
    >
      {label}
    </button>
  )
}
