'use client'
import { useRef, useState } from 'react'
import Image from 'next/image'
import type { Menu } from '@/content/menu'
import { cx } from '@/lib/cx'
import { nf } from '@/lib/rupiah'

/** Ubin menu (PRD 4.3, 11): tablet 80 px foto 60, HP 72 px foto 58. Tahan 500 ms membuka detail. */
export function UbinMenu({
  m,
  qty,
  habis,
  atur,
  hp,
  prioritas,
  onTambah,
  onTahan,
}: {
  m: Menu
  qty: number
  habis: boolean
  atur: boolean
  hp?: boolean
  prioritas?: boolean
  onTambah: () => void
  onTahan: () => void
}) {
  const [kedip, setKedip] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const ditahan = useRef(false)

  const mulai = () => {
    ditahan.current = false
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      ditahan.current = true
      onTahan()
    }, 500)
  }
  const batal = () => clearTimeout(timer.current)

  const label = habis
    ? `${m.nama} habis${atur ? ', ketuk untuk mengaktifkan' : ''}`
    : `${m.nama}, ${nf(m.harga)}${qty ? `, ${qty} di keranjang` : ''}${atur ? ', ketuk untuk menandai habis' : ''}`

  const foto = hp ? 'size-[58px]' : 'size-[calc(var(--ubin-h,80px)-20px)]'
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={habis && !atur ? true : undefined}
      onPointerDown={mulai}
      onPointerUp={batal}
      onPointerLeave={batal}
      onPointerCancel={batal}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (ditahan.current) return
        onTambah()
        if (!habis && !atur) setKedip((k) => k + 1)
      }}
      className={cx(
        'relative flex w-full items-center gap-2.5 rounded-[14px] pr-2.5 pl-2 text-left select-none [-webkit-touch-callout:none]',
        hp ? 'h-[72px]' : 'h-[var(--ubin-h,80px)]',
        habis
          ? 'border-[1.5px] border-dashed border-garis-habis bg-permukaan text-habis-nama'
          : atur
            ? 'border-2 border-dashed border-garis-input bg-white'
            : qty > 0
              ? 'border-2 border-marun bg-white'
              : 'border-2 border-white bg-white',
      )}
    >
      {kedip > 0 && (
        <span key={`k${kedip}`} aria-hidden className="pointer-events-none absolute inset-0 rounded-[12px] motion-safe:animate-kedip" />
      )}
      <span className={cx(foto, 'relative flex-none overflow-hidden rounded-xl', habis ? 'bg-white' : 'bg-permukaan')}>
        <Image
          src={m.gambar}
          alt=""
          width={64}
          height={64}
          sizes="64px"
          priority={prioritas}
          unoptimized
          className={cx('size-full object-cover', habis && 'opacity-30 grayscale')}
        />
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className={cx('leading-tight font-bold', hp ? 'text-[17px]' : 'text-[clamp(16px,calc(var(--ubin-h,80px)/5.4),19px)]')}>{m.nama}</span>
        {habis ? (
          <span className="rounded-md bg-garis px-1.5 py-0.5 text-[11px] font-extrabold text-teks-isi">HABIS</span>
        ) : (
          <span className={cx('tn font-semibold text-teks-sekunder', hp ? 'text-[15px]' : 'text-[clamp(15px,calc(var(--ubin-h,80px)/6),17px)]')}>{nf(m.harga)}</span>
        )}
      </span>
      {qty > 0 && !atur && !habis && (
        <span
          key={`q${qty}`}
          aria-hidden
          className={cx(
            'tn absolute top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-marun px-1.5 text-[13px] font-extrabold text-white motion-safe:animate-[centang_120ms_ease-out]',
            hp ? 'left-[52px]' : 'left-[calc(var(--ubin-h,80px)-26px)]',
          )}
        >
          {qty}
        </span>
      )}
    </button>
  )
}
