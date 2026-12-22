'use client'
import { useState } from 'react'
import { kategori, type Kategori } from '@/content/menu'
import { warung } from '@/content/warung'
import { Chip } from '../ui/Chip'
import type { Pesanan } from './usePesanan'
import { UbinMenu } from './UbinMenu'

/** Grid tablet: 4 kolom, satu kolom per kategori; tab kategori bila menu > batas (PRD 4.3). */
export function GridMenu({ p, atur }: { p: Pesanan; atur: boolean }) {
  const pakaiTab = p.menu.length > warung.batasMenuTanpaTab
  const [tab, setTab] = useState<Kategori>('bakso')
  let urut = 0
  const ubin = (k: Kategori) =>
    p.menu
      .filter((m) => m.kategori === k)
      .map((m) => (
        <UbinMenu
          key={m.slug}
          m={m}
          qty={p.qtyPerMenu.get(m.slug) ?? 0}
          habis={!!p.habis?.has(m.slug)}
          atur={atur}
          prioritas={urut++ < 8}
          onTambah={() => p.tambah(m)}
          onTahan={() => p.tahan(m)}
        />
      ))

  if (pakaiTab)
    return (
      <div className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Kategori" className="flex gap-2">
          {kategori.map((k) => (
            <Chip key={k.id} jenis="radio" label={k.nama} aktif={tab === k.id} onClick={() => setTab(k.id)} />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2" style={{ ['--ubin-h' as string]: 'clamp(80px, calc((100dvh - 230px) / 7), 116px)' }}>
          {ubin(tab)}
        </div>
      </div>
    )

  return (
    <div
      className="grid grid-cols-4 content-start gap-3"
      style={{ ['--ubin-h' as string]: atur ? 'clamp(72px, calc((100dvh - 262px) / 7), 116px)' : 'clamp(80px, calc((100dvh - 190px) / 7), 116px)' }}
    >
      {kategori.map((k) => (
        <section key={k.id} aria-labelledby={`kat-${k.id}`} className="flex min-w-0 flex-col gap-1.5">
          <h2 id={`kat-${k.id}`} className="mb-0.5 px-1 text-[15px] font-extrabold">
            {k.nama}
          </h2>
          {ubin(k.id)}
        </section>
      ))}
    </div>
  )
}
