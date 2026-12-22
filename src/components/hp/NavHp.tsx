'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Banknote, Lock, Menu as IkonMenu } from 'lucide-react'
import { warung } from '@/content/warung'
import { cx } from '@/lib/cx'
import { useTagihanTerbuka } from '@/lib/data'
import { kunciLayar } from '@/lib/kunci'
import type { Shift } from '@/lib/tipe'
import { useUi } from '@/store/ui'
import { infoShift, useJumlahBelumBayar } from '../kasir/NavAtas'
import { PilihMeja } from '../kasir/PilihMeja'
import { Sheet, TombolTutup } from '../ui/Overlay'

/** Kepala HP + sheet navigasi (PRD 8.2). */
export function NavHp({ shift }: { shift: Shift | null }) {
  const path = usePathname()
  const [buka, setBuka] = useState(false)
  const mode = useUi((s) => s.mode)
  const meja = useUi((s) => s.meja)
  const diPesanan = path === '/kasir'
  const sub =
    shift && diPesanan
      ? `Shift ${shift.nomor} · ${shift.kasir} · ${mode === 'bungkus' ? 'Bungkus' : meja ? `Meja ${meja}` : 'pilih meja'}`
      : infoShift(shift)

  return (
    <>
      <header className="flex flex-none items-center justify-between gap-2 bg-white px-4 pt-3.5 pb-2">
        <div className="min-w-0">
          <div className="truncate text-[19px] font-extrabold">{warung.nama}</div>
          <div className="tn truncate text-xs text-teks-sekunder">{sub}</div>
        </div>
        <div className="flex gap-1.5">
          <Link
            href="/kasir/kas"
            aria-label="Kas"
            className="flex size-12 items-center justify-center rounded-[10px] border-[1.5px] border-garis-input"
          >
            <Banknote aria-hidden size={20} strokeWidth={2} />
          </Link>
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={buka}
            onClick={() => setBuka(true)}
            className="flex size-12 items-center justify-center rounded-[10px] border-[1.5px] border-garis-input"
          >
            <IkonMenu aria-hidden size={20} strokeWidth={2} />
          </button>
        </div>
      </header>
      <SheetMenu buka={buka} tutup={() => setBuka(false)} shift={shift} diPesanan={diPesanan} />
    </>
  )
}

function SheetMenu({ buka, tutup, shift, diPesanan }: { buka: boolean; tutup: () => void; shift: Shift | null; diPesanan: boolean }) {
  const router = useRouter()
  const path = usePathname()
  const belum = useJumlahBelumBayar()
  const tagihan = useTagihanTerbuka()
  const sibuk = new Set((tagihan ?? []).filter((t) => t.jenis === 'meja').map((t) => t.meja!))
  const { mode, meja, setKeranjang } = useUi()

  const item = [
    { href: '/kasir', label: 'Pesanan' },
    { href: '/kasir/meja', label: 'Meja', badge: belum },
    { href: '/kasir/riwayat', label: 'Riwayat' },
    { href: '/kasir/kas', label: 'Kas' },
    { href: '/kasir/laporan', label: 'Laporan' },
    { href: '/kasir/info', label: 'Info' },
    ...(shift
      ? [
          { href: '/kasir?atur=1', label: 'Atur habis' },
          { href: '/kasir/tutup-shift', label: 'Tutup shift' },
        ]
      : []),
  ]

  return (
    <Sheet open={buka} onClose={tutup} label="Menu" sisi="bawah">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="text-xl font-extrabold">{diPesanan ? 'Pesanan untuk' : 'Menu'}</h2>
        <TombolTutup onClick={tutup} />
      </div>
      <div className="flex flex-col gap-4 overflow-auto px-4 pb-5">
        {diPesanan && (
          <div className="flex flex-col gap-2">
            <PilihMeja
              gelap={false}
              meja={mode === 'makan' ? meja : null}
              sibuk={sibuk}
              onPilih={(n) => {
                setKeranjang({ mode: 'makan', meja: n })
                tutup()
              }}
            />
            <button
              type="button"
              aria-pressed={mode === 'bungkus'}
              onClick={() => {
                setKeranjang({ mode: 'bungkus' })
                tutup()
              }}
              className={cx(
                'h-12 rounded-[10px] border-[1.5px] text-base font-bold',
                mode === 'bungkus' ? 'border-tinta bg-tinta text-white' : 'border-garis-input bg-white',
              )}
            >
              Bungkus / atas nama
            </button>
          </div>
        )}
        <nav aria-label="Menu utama" className="grid grid-cols-2 gap-2">
          {item.map((x) => {
            const aktif = x.href === path
            return (
              <Link
                key={x.href}
                href={x.href}
                onClick={tutup}
                aria-current={aktif ? 'page' : undefined}
                className={cx(
                  'flex h-13 items-center justify-between rounded-xl border-[1.5px] px-4 text-base font-bold',
                  aktif ? 'border-marun bg-marun-tint text-marun' : 'border-garis bg-white',
                )}
              >
                {x.label}
                {!!x.badge && (
                  <span className="tn rounded-full border border-belum-garis bg-belum-tint px-2 text-xs font-extrabold text-belum">
                    {x.badge}
                  </span>
                )}
              </Link>
            )
          })}
          <button
            type="button"
            onClick={() => {
              kunciLayar()
              router.replace('/')
            }}
            className="col-span-2 flex h-13 items-center justify-center gap-2 rounded-xl border-[1.5px] border-garis-input text-base font-bold"
          >
            <Lock aria-hidden size={20} /> Kunci layar
          </button>
        </nav>
      </div>
    </Sheet>
  )
}
