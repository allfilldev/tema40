'use client'
import { useState } from 'react'
import { useHp } from '@/lib/hooks'
import { Button } from '../ui/Button'
import { Dialog, TombolTutup } from '../ui/Overlay'

/** Input nama pendek untuk tagihan tanpa meja (PRD 4.6). */
export function DialogAtasNama({ open, onClose, onSimpan }: { open: boolean; onClose: () => void; onSimpan: (nama: string) => void }) {
  const hp = useHp()
  const [nama, setNama] = useState('')
  const ok = nama.trim().length > 0
  return (
    <Dialog open={open} onClose={onClose} label="Simpan atas nama" lebar={440} bawah={hp}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!ok) return
          onSimpan(nama.trim())
          setNama('')
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">Simpan atas nama</h2>
          <TombolTutup onClick={onClose} />
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-bold text-teks-sekunder">Nama pemesan (maksimal 20 huruf)</span>
          <input
            data-autofocus
            type="text"
            maxLength={20}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Bu Sari"
            className="h-13 rounded-xl border-[1.5px] border-garis-input px-3.5 text-lg"
          />
        </label>
        <Button type="submit" varian="utama" ukuran="xl" disabled={!ok}>
          Simpan
        </Button>
      </form>
    </Dialog>
  )
}
