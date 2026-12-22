'use client'
import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import { bacaFlagSimulasi, cekPenyimpanan, cobaLagi, pakaiTanpaSimpan } from '@/lib/penyimpanan'
import { useUi } from '@/store/ui'
import { Button } from './ui/Button'

/** Cek penyimpanan sebelum aplikasi dipakai (PRD 4.15, T-ErrorBlokir) dan bingkai tablet (PRD 8.1). */
export function Gerbang({ children }: { children: ReactNode }) {
  const status = useUi((s) => s.statusSimpan)
  const setStatus = useUi((s) => s.setStatusSimpan)
  const cetak = usePathname()?.startsWith('/cetak')

  useEffect(() => {
    bacaFlagSimulasi()
    let batal = false
    cekPenyimpanan().then((ok) => {
      if (!batal) setStatus(ok ? 'ok' : 'diblokir')
    })
    return () => {
      batal = true
    }
  }, [setStatus])

  if (cetak) return status === 'ok' || status === 'tanpaSimpan' ? <>{children}</> : null

  return (
    <div className="flex min-h-dvh bg-permukaan">
      <div className="relative flex h-dvh w-full flex-col overflow-clip bg-permukaan text-tinta">
        {status === 'tanpaSimpan' && (
          <div role="alert" className="flex-none bg-batal px-4 py-2 text-center text-sm font-bold text-white">
            Mode tanpa simpan. Data hilang saat tab ditutup.
          </div>
        )}
        {status === 'diblokir' ? <LayarBlokir /> : status === 'cek' ? null : children}
      </div>
    </div>
  )
}

function LayarBlokir() {
  return (
    <main className="flex flex-1 items-center justify-center overflow-auto p-4 lg:p-8">
      <div className="flex w-full max-w-[640px] flex-col gap-4 rounded-3xl border-[1.5px] border-batal bg-white p-6 lg:p-8">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-batal-tint text-batal">
          <AlertTriangle aria-hidden size={28} strokeWidth={2} />
        </div>
        <h1 className="text-2xl font-extrabold lg:text-[30px]">Browser ini tidak mengizinkan aplikasi menyimpan data.</h1>
        <p className="text-[17px] leading-relaxed text-teks-isi">
          Biasanya karena mode penyamaran (incognito) atau pengaturan situs yang memblokir penyimpanan. Tanpa penyimpanan,
          transaksi tidak bisa dicatat.
        </p>
        <ul className="list-disc pl-5 text-base leading-loose text-teks-isi">
          <li>Buka Pentol di tab biasa, bukan mode penyamaran.</li>
          <li>Izinkan cookie dan data situs untuk alamat ini.</li>
        </ul>
        <div className="flex flex-wrap gap-2.5">
          <Button varian="utama" ukuran="lg" className="font-extrabold" onClick={() => cobaLagi()}>
            Coba lagi
          </Button>
          <Button varian="garis" ukuran="lg" onClick={() => pakaiTanpaSimpan()}>
            Pakai tanpa simpan
          </Button>
        </div>
        <p className="rounded-[10px] bg-batal-tint px-3 py-2.5 text-sm text-batal">
          Mode tanpa simpan memakai pita merah tetap: data hilang saat tab ditutup.
        </p>
      </div>
    </main>
  )
}
