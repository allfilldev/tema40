'use client'
import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { BarKeranjang } from '@/components/hp/BarKeranjang'
import { ListMenu } from '@/components/hp/ListMenu'
import { GridMenu } from '@/components/kasir/GridMenu'
import { PanelKeranjang } from '@/components/kasir/PanelKeranjang'
import { SheetDetail } from '@/components/kasir/SheetDetail'
import { usePesanan } from '@/components/kasir/usePesanan'
import { teks } from '@/content/teks'
import { useHp } from '@/lib/hooks'
import { useUi } from '@/store/ui'

export default function Halaman() {
  return (
    <Suspense>
      <Pesanan />
    </Suspense>
  )
}

/** Pesanan (S3, S4, S6, S7, S13, S17). */
function Pesanan() {
  const cari = useSearchParams()
  const router = useRouter()
  const hp = useHp()
  const atur = cari.get('atur') === '1'
  const atasNamaId = cari.get('tagihan')
  const p = usePesanan({ atur, atasNamaId })
  const draftSiap = useUi((s) => s.draftSiap)

  // ?meja=N dari layar Meja
  useEffect(() => {
    const m = Number(cari.get('meja'))
    if (m > 0) {
      useUi.getState().setKeranjang({ mode: 'makan', meja: m })
      router.replace('/kasir')
    }
  }, [cari, router])

  if (!draftSiap) return null

  const pitaAtur = atur && (
    <div className="flex items-center gap-3 rounded-xl border-[1.5px] border-dashed border-garis-input bg-white px-3.5 py-2.5">
      <span className="flex-1 text-[15px] text-teks-isi">
        <b className="text-tinta">Ketuk menu yang habis hari ini.</b> Ketuk lagi untuk mengaktifkan. {teks.batas.habis}
      </span>
      <button
        type="button"
        onClick={() => router.replace('/kasir')}
        className="h-12 rounded-[10px] bg-tinta px-4 text-[15px] font-bold text-white"
      >
        Selesai
      </button>
    </div>
  )

  if (hp)
    return (
      <>
        {pitaAtur && <div className="flex-none px-4 pt-2">{pitaAtur}</div>}
        <ListMenu p={p} atur={atur} />
        {!atur && <BarKeranjang p={p} atasNama={!!atasNamaId} />}
        <SheetDetail onHapus={p.hapus} />
      </>
    )

  return (
    <div className="flex min-h-0 flex-1">
      <main className="relative flex min-w-0 flex-1 flex-col gap-2.5 overflow-auto px-4 py-3.5">
        {pitaAtur}
        <GridMenu p={p} atur={atur} />
      </main>
      <PanelKeranjang p={p} atasNama={!!atasNamaId} />
      <SheetDetail onHapus={p.hapus} />
    </div>
  )
}
