'use client'
import { Minus, Plus } from 'lucide-react'
import { cx } from '@/lib/cx'

export function Stepper({
  nilai,
  onChange,
  min = 0,
  max = 99,
  label,
  gelap,
  kecil,
}: {
  nilai: number
  onChange: (n: number) => void
  min?: number
  max?: number
  label: string
  gelap?: boolean
  kecil?: boolean
}) {
  const t = kecil ? 'size-12' : 'size-12'
  const tombol = cx(
    t,
    'flex items-center justify-center rounded-xl border-[1.5px] disabled:opacity-40',
    gelap ? 'border-garis-gelap-2 text-white' : 'border-garis-input bg-white text-tinta',
  )
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" aria-label={`Kurangi ${label}`} className={tombol} disabled={nilai <= min} onClick={() => onChange(nilai - 1)}>
        <Minus aria-hidden size={20} strokeWidth={2} />
      </button>
      <output aria-live="polite" className="tn min-w-11 text-center text-2xl font-extrabold">
        {nilai}
      </output>
      <button type="button" aria-label={`Tambah ${label}`} className={tombol} disabled={nilai >= max} onClick={() => onChange(nilai + 1)}>
        <Plus aria-hidden size={20} strokeWidth={2} />
      </button>
    </div>
  )
}
