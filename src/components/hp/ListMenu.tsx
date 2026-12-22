'use client'
import { useState } from 'react'
import { kategori, type Kategori } from '@/content/menu'
import { cx } from '@/lib/cx'
import type { Pesanan } from '../kasir/usePesanan'
import { UbinMenu } from '../kasir/UbinMenu'

/** HP: chip kategori + daftar 1 kolom (PRD 8.2). */
export function ListMenu({ p, atur }: { p: Pesanan; atur: boolean }) {
  const [kat, setKat] = useState<Kategori>('bakso')
  return (
    <>
      <div role="radiogroup" aria-label="Kategori" className="tanpa-scrollbar flex flex-none gap-1.5 overflow-x-auto border-b border-garis bg-white px-4 pt-1.5 pb-2.5">
        {kategori.map((k) => (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={kat === k.id}
            onClick={() => setKat(k.id)}
            className={cx(
              'h-12 rounded-full border-[1.5px] px-3 text-sm font-bold whitespace-nowrap',
              kat === k.id ? 'border-marun bg-marun text-white' : 'border-garis-input bg-white',
            )}
          >
            {k.nama}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-auto px-4 py-3">
        {p.menu
          .filter((m) => m.kategori === kat)
          .map((m, i) => (
            <UbinMenu
              key={m.slug}
              hp
              m={m}
              qty={p.qtyPerMenu.get(m.slug) ?? 0}
              habis={!!p.habis?.has(m.slug)}
              atur={atur}
              prioritas={i < 6}
              onTambah={() => p.tambah(m)}
              onTahan={() => p.tahan(m)}
            />
          ))}
      </div>
    </>
  )
}
