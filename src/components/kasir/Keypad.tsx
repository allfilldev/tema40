'use client'
import { Delete } from 'lucide-react'
import { cx } from '@/lib/cx'

export const TOMBOL_KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'] as const

/** Tambahkan satu tombol ke teks angka (maksimal 9 digit). */
export function ketikAngka(teks: string, k: string, maks = 9): string {
  if (k === '⌫') return teks.slice(0, -1)
  if (k === 'C') return ''
  const t = (teks + k).replace(/^0+/, '')
  return t.length > maks ? teks : t
}

export function Keypad({
  onKey,
  tinggi = 'h-16',
  className,
  tanpa000,
}: {
  onKey: (k: string) => void
  tinggi?: string
  className?: string
  tanpa000?: boolean
}) {
  return (
    <div className={cx('grid grid-cols-3 gap-2', className)}>
      {TOMBOL_KEYPAD.map((k) =>
        tanpa000 && k === '000' ? (
          <span key={k} />
        ) : (
          <button
            key={k}
            type="button"
            aria-label={k === '⌫' ? 'Hapus angka' : `Angka ${k}`}
            onClick={() => onKey(k)}
            className={cx(
              tinggi,
              'tn flex items-center justify-center rounded-xl border border-garis bg-white text-[22px] font-bold text-tinta active:bg-permukaan',
            )}
          >
            {k === '⌫' ? <Delete aria-hidden size={24} strokeWidth={2} /> : k}
          </button>
        ),
      )}
    </div>
  )
}
