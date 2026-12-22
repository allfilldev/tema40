'use client'
import { useState } from 'react'
import { useHp } from '@/lib/hooks'
import { rp } from '@/lib/rupiah'
import { Button } from '../ui/Button'
import { Dialog, TombolTutup } from '../ui/Overlay'
import { Keypad, ketikAngka } from './Keypad'

/** Keypad nominal dalam dialog (tablet) atau sheet bawah (HP). */
export function DialogNominal({
  open,
  onClose,
  judul,
  label = 'Simpan',
  awal = '',
  onSimpan,
  validasi,
}: {
  open: boolean
  onClose: () => void
  judul: string
  label?: string
  awal?: string
  onSimpan: (n: number) => void
  validasi?: (n: number) => string | null
}) {
  const hp = useHp()
  const [teks, setTeks] = useState(awal)
  const n = Number(teks || 0)
  const salah = validasi?.(n) ?? (n <= 0 ? 'Isi nominal dulu.' : null)
  return (
    <Dialog open={open} onClose={onClose} label={judul} lebar={420} bawah={hp}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">{judul}</h2>
        <TombolTutup onClick={onClose} />
      </div>
      <output aria-live="polite" className="tn mb-3 block text-[44px] leading-none font-extrabold">
        {rp(n)}
      </output>
      <Keypad onKey={(k) => setTeks((t) => ketikAngka(t, k))} tinggi={hp ? 'h-14' : 'h-16'} />
      <p className="mt-2 min-h-5 text-sm text-teks-sekunder">{teks && salah ? salah : ''}</p>
      <Button
        varian="utama"
        ukuran="xl"
        className="mt-1 w-full"
        disabled={!!salah}
        onClick={() => {
          onSimpan(n)
          setTeks('')
        }}
      >
        {label}
      </Button>
    </Dialog>
  )
}
