'use client'
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { IsiDapur, IsiShift, IsiStruk, IsiTagihan, KertasBingkai } from '@/components/cetak/Kertas'
import { db } from '@/lib/db'
import { hitungLaci } from '@/lib/shift'

export default function Halaman() {
  return (
    <Suspense>
      <Cetak />
    </Suspense>
  )
}

/** Halaman cetak 58 mm (PRD 4.10). Dibuka di iframe tersembunyi oleh lib/cetak.ts. */
function Cetak() {
  const q = useSearchParams()
  const jenis = q.get('jenis')
  const id = q.get('id') ?? ''
  const ronde = q.get('ronde') ? Number(q.get('ronde')) : undefined
  const [isi, setIsi] = useState<ReactNode | null>(null)
  const [galat, setGalat] = useState('')

  useEffect(() => {
    let batal = false
    ;(async () => {
      const d = db()
      let node: ReactNode = null
      if (jenis === 'struk') {
        const trx = await d.transaksi.get(id)
        if (trx) node = <IsiStruk trx={trx} />
      } else if (jenis === 'tagihan') {
        const t = await d.tagihan.get(id)
        if (t) node = <IsiTagihan tagihan={t} sekarang={Date.now()} />
      } else if (jenis === 'dapur') {
        const t = await d.tagihan.get(id)
        const shift = (await d.shift.toArray()).find((s) => !s.ditutupPada)
        if (t) node = <IsiDapur tagihan={t} rondeNo={ronde} kasir={shift?.kasir} />
      } else if (jenis === 'shift') {
        const s = await d.shift.get(id)
        if (s) {
          const trx = await d.transaksi.where('shiftId').equals(s.id).toArray()
          const kas = await d.kas.where('shiftId').equals(s.id).toArray()
          const lunas = trx.filter((t) => t.status === 'lunas')
          const laci = hitungLaci(s.modalAwal, trx, kas)
          const dihitung = s.hitung?.total ?? Number(q.get('dihitung') ?? laci.seharusnya)
          node = (
            <IsiShift
              shift={{ ...s, catatanSelisih: s.catatanSelisih ?? q.get('catatan') ?? undefined }}
              laci={laci}
              dihitung={dihitung}
              penjualan={lunas.reduce((a, t) => a + t.total, 0)}
              qris={lunas.reduce((a, t) => a + t.bayar.bagianQris, 0)}
              jumlah={lunas.length}
              porsi={lunas.reduce((a, t) => a + t.porsi, 0)}
              dibatalkan={trx.length - lunas.length}
            />
          )
        }
      }
      if (batal) return
      if (!node) setGalat('Data untuk dicetak tidak ditemukan.')
      setIsi(node)
    })()
    return () => {
      batal = true
    }
  }, [jenis, id, ronde, q])

  useEffect(() => {
    if (!isi) return
    // tunggu font dan tata letak, lalu beri tahu induk
    document.fonts?.ready.then(() => {
      requestAnimationFrame(() => {
        if (window.parent !== window) window.parent.postMessage('pentol-cetak-siap', window.location.origin)
      })
    })
  }, [isi])

  if (galat) return <p className="p-6 text-tinta">{galat}</p>
  if (!isi) return null
  return (
    <main className="bg-white py-4 text-black">
      <KertasBingkai>{isi}</KertasBingkai>
      {window.parent === window && (
        <div className="cetak-sembunyi mt-4 flex justify-center">
          <button type="button" onClick={() => window.print()} className="h-12 rounded-xl bg-marun px-5 font-bold text-white">
            Cetak
          </button>
        </div>
      )}
    </main>
  )
}
