'use client'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Banknote, Lock, MinusCircle } from 'lucide-react'
import { warung } from '@/content/warung'
import { cx } from '@/lib/cx'
import { useTagihanTerbuka } from '@/lib/data'
import { kunciLayar } from '@/lib/kunci'
import { jamWIB } from '@/lib/nomor'
import type { Shift } from '@/lib/tipe'

export const TAB_NAV = [
  { href: '/kasir', label: 'Pesanan' },
  { href: '/kasir/meja', label: 'Meja' },
  { href: '/kasir/riwayat', label: 'Riwayat' },
  { href: '/kasir/laporan', label: 'Laporan' },
  { href: '/kasir/info', label: 'Info' },
] as const

export function infoShift(shift: Shift | null): string {
  return shift ? `Shift ${shift.nomor} · ${shift.kasir} · buka ${jamWIB(shift.dibukaPada)}` : 'Shift belum dibuka'
}

export function useJumlahBelumBayar(): number {
  const t = useTagihanTerbuka()
  return (t ?? []).filter((x) => x.jenis !== 'bungkus').length
}

const dasarTombol = 'inline-flex h-12 items-center gap-2 rounded-xl border-[1.5px] px-3.5 text-[15px] font-bold'
const tombolKanan = cx(dasarTombol, 'border-garis-input bg-white text-tinta active:bg-permukaan')
const tombolAktif = cx(dasarTombol, 'border-tinta bg-tinta text-white active:bg-tinta-3')

/** Navigasi atas 64 px (PRD 2.5, 4.3). Tombol 48 px (dinaikkan dari 44 di mockup). */
export function NavAtas({ shift }: { shift: Shift | null }) {
  const path = usePathname()
  const router = useRouter()
  const cari = useSearchParams()
  const atur = path === '/kasir' && cari.get('atur') === '1'
  const belum = useJumlahBelumBayar()

  return (
    <header className="flex h-16 flex-none items-center gap-2.5 border-b border-garis bg-white px-4">
      <div className="w-[200px] min-w-0">
        <div className="truncate text-lg font-extrabold">{warung.nama}</div>
        <div className="tn truncate text-xs text-teks-sekunder">{infoShift(shift)}</div>
      </div>
      <nav aria-label="Menu utama" className="flex flex-1 gap-0.5">
        {TAB_NAV.map((t) => {
          const aktif = t.href === '/kasir' ? path === '/kasir' : path?.startsWith(t.href)
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={aktif ? 'page' : undefined}
              className={cx(
                'inline-flex h-12 items-center gap-1 rounded-[10px] px-3 text-[15px] font-bold',
                aktif ? 'bg-marun-tint text-marun' : 'text-teks-isi hover:bg-permukaan',
              )}
            >
              {t.label}
              {t.href === '/kasir/meja' && belum > 0 && (
                <span
                  aria-label={`${belum} belum bayar`}
                  className="tn inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-belum-garis bg-belum-tint px-1.5 text-xs font-extrabold text-belum"
                >
                  {belum}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <Link href="/kasir/kas" className={tombolKanan}>
        <Banknote aria-hidden size={20} strokeWidth={2} />
        Kas
      </Link>
      {shift && (
        <button
          type="button"
          aria-pressed={atur}
          onClick={() => router.replace(atur ? '/kasir' : '/kasir?atur=1')}
          className={atur ? tombolAktif : tombolKanan}
        >
          <MinusCircle aria-hidden size={20} strokeWidth={2} />
          {atur ? 'Selesai atur' : 'Atur habis'}
        </button>
      )}
      {shift && (
        <Link href="/kasir/tutup-shift" className={tombolKanan}>
          Tutup shift
        </Link>
      )}
      <button
        type="button"
        aria-label="Kunci layar"
        onClick={() => {
          kunciLayar()
          router.replace('/')
        }}
        className="flex size-12 items-center justify-center rounded-xl border-[1.5px] border-garis-input text-tinta active:bg-permukaan"
      >
        <Lock aria-hidden size={20} strokeWidth={2} />
      </button>
    </header>
  )
}
