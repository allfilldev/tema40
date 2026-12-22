'use client'
import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Printer } from 'lucide-react'
import { IsiDapur, IsiStruk, KertasBingkai } from '@/components/cetak/Kertas'
import { TogglePengaturan } from '@/components/kasir/TogglePengaturan'
import { Badge } from '@/components/ui/Badge'
import { teks } from '@/content/teks'
import { cetak } from '@/lib/cetak'
import { db } from '@/lib/db'
import { formatNomor } from '@/lib/nomor'

export default function Halaman() {
  return (
    <Suspense>
      <Struk />
    </Suspense>
  )
}

/** Struk dan tiket dapur (S11, T-Struk). */
function Struk() {
  const id = useSearchParams().get('trx') ?? ''
  const data = useLiveQuery(async () => {
    const trx = await db().transaksi.get(id)
    const tagihan = trx ? await db().tagihan.get(trx.tagihanId) : undefined
    return { trx, tagihan }
  }, [id])
  if (!data) return null
  const { trx, tagihan } = data
  if (!trx)
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <h1 className="text-2xl font-extrabold">Transaksi tidak ditemukan.</h1>
        <Link href="/kasir/riwayat" className="flex h-14 items-center rounded-xl bg-marun px-6 font-extrabold text-white">
          Ke riwayat
        </Link>
      </main>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <main className="flex flex-1 flex-col items-center gap-7 overflow-auto bg-segmen p-6 lg:flex-row lg:items-start lg:justify-center">
        <KertasBingkai judul="Struk pelanggan · 58 mm">
          <IsiStruk trx={trx} />
        </KertasBingkai>
        {tagihan && (
          <KertasBingkai judul="Tiket dapur · 58 mm">
            <IsiDapur tagihan={tagihan} kasir={trx.kasir} />
          </KertasBingkai>
        )}
      </main>
      <aside className="flex flex-none flex-col gap-3.5 border-garis bg-white p-[22px] lg:w-[380px] lg:border-l">
        {trx.status === 'lunas' ? (
          <span className="flex w-max items-center gap-2 rounded-full bg-lunas-tint px-3.5 py-2 font-extrabold text-lunas">
            <Check aria-hidden size={18} /> Lunas · {formatNomor(trx.nomor)}
          </span>
        ) : (
          <Badge nada="batal" className="px-3.5 py-2 text-sm">
            Dibatalkan · {formatNomor(trx.nomor)}
          </Badge>
        )}
        <h1 className="text-2xl font-extrabold">Cetak struk</h1>
        <button
          type="button"
          onClick={() => cetak('struk', trx.id)}
          className="flex h-15 items-center justify-center gap-2 rounded-[14px] bg-marun text-[17px] font-extrabold text-white active:bg-marun-tekan"
        >
          <Printer aria-hidden size={20} /> Cetak struk
        </button>
        {tagihan && (
          <button
            type="button"
            onClick={() => cetak('dapur', tagihan.id)}
            className="h-13 rounded-xl border-[1.5px] border-garis-input bg-white text-[15px] font-bold"
          >
            Cetak tiket dapur
          </button>
        )}
        <div className="flex flex-col border-t border-garis pt-3">
          <TogglePengaturan kunci="cetakOtomatis" garis={false} />
          <TogglePengaturan kunci="cetakTiketDapur" garis={false} />
        </div>
        <p className="rounded-xl bg-permukaan p-3 text-sm leading-normal text-teks-isi">{teks.batas.cetak}</p>
        <div className="flex-1" />
        <Link
          href="/kasir"
          className="flex h-14 items-center justify-center rounded-xl border-[1.5px] border-tinta text-base font-bold"
        >
          Transaksi baru
        </Link>
      </aside>
    </div>
  )
}
