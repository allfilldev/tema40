'use client'
import { useState, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { hapusDataLama } from '@/lib/aksi'
import { unduhCadangan } from '@/lib/cadangan'
import { cx } from '@/lib/cx'
import { matikanSimulasiPenuh, simpanUlang } from '@/lib/penyimpanan'
import { useUi } from '@/store/ui'

/** Pita kuning peringatan (belum-tint). */
export function PitaKuning({ children, aksi, className }: { children: ReactNode; aksi?: ReactNode; className?: string }) {
  return (
    <div
      role="status"
      className={cx(
        'flex flex-wrap items-center gap-3 rounded-[14px] border border-belum-garis bg-belum-tint px-3.5 py-3 text-[15px] leading-snug text-belum',
        className,
      )}
    >
      <span className="min-w-0 flex-1">{children}</span>
      {aksi}
    </div>
  )
}

export function TombolPita({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-12 rounded-[10px] border-[1.5px] border-belum bg-white px-3.5 text-sm font-bold text-belum"
    >
      {children}
    </button>
  )
}

/** Pita merah menetap saat penyimpanan penuh (PRD 4.15, T-ErrorPenuh, M6). */
export function PitaPenuh() {
  const antrian = useUi((s) => s.antrianSimpan)
  const [sibuk, setSibuk] = useState(false)
  const [pesan, setPesan] = useState('')
  if (!antrian.length) return null

  async function jalankan(fn: () => Promise<unknown>) {
    setSibuk(true)
    setPesan('')
    try {
      await fn()
      matikanSimulasiPenuh()
      const ok = await simpanUlang()
      setPesan(ok ? '' : 'Masih penuh. Hapus data lama lalu coba lagi.')
    } finally {
      setSibuk(false)
    }
  }

  return (
    <div
      role="alert"
      className="flex flex-none flex-wrap items-center gap-3 border-b-[1.5px] border-batal bg-batal-tint px-4 py-2.5 motion-safe:animate-turun"
    >
      <AlertTriangle aria-hidden size={22} className="text-batal" />
      <span className="min-w-0 flex-1 text-[15px]">
        <b>Penyimpanan browser penuh. Transaksi terakhir belum tersimpan.</b> Data masih ditahan di layar ini. Unduh
        cadangan dulu, lalu hapus data lama.
        {pesan && <span className="block font-bold text-batal">{pesan}</span>}
      </span>
      <button
        type="button"
        disabled={sibuk}
        onClick={() => jalankan(unduhCadangan)}
        className="h-12 rounded-[10px] bg-tinta px-3.5 text-sm font-bold text-white disabled:opacity-50"
      >
        Unduh cadangan sekarang
      </button>
      <button
        type="button"
        disabled={sibuk}
        onClick={() => jalankan(() => hapusDataLama())}
        className="h-12 rounded-[10px] border-[1.5px] border-batal bg-white px-3.5 text-sm font-bold text-batal disabled:opacity-50"
      >
        Hapus data lebih dari 90 hari
      </button>
    </div>
  )
}
