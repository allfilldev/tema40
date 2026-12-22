'use client'
import { ubahPengaturan } from '@/lib/aksi'
import { usePengaturan } from '@/lib/data'
import type { Pengaturan } from '@/lib/tipe'

export const LABEL_PENGATURAN: Record<keyof Pengaturan, string> = {
  cetakOtomatis: 'Buka dialog cetak otomatis setelah bayar',
  cetakTiketDapur: 'Cetak tiket dapur saat simpan ke meja',
  kunciOtomatis: 'Kunci layar otomatis setelah 10 menit',
  getar: 'Getar pendek saat menambah menu (HP)',
}

export function TogglePengaturan({ kunci, garis = true }: { kunci: keyof Pengaturan; garis?: boolean }) {
  const p = usePengaturan()
  return (
    <label className={`flex min-h-12 items-center justify-between gap-3 text-[15px] ${garis ? 'border-b border-garis' : ''}`}>
      <span>{LABEL_PENGATURAN[kunci]}</span>
      <input
        type="checkbox"
        role="switch"
        checked={p[kunci]}
        onChange={(e) => ubahPengaturan({ [kunci]: e.target.checked })}
        className="size-6 flex-none accent-marun"
      />
    </label>
  )
}
