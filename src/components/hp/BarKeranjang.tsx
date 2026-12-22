'use client'
import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { jamWIB } from '@/lib/nomor'
import { ringkasPilihan } from '@/lib/pilihan'
import { nf, rp } from '@/lib/rupiah'
import { subtotal } from '@/lib/hitung'
import { ubahQty } from '@/lib/keranjang'
import { useUi } from '@/store/ui'
import { DialogAtasNama } from '../kasir/DialogAtasNama'
import type { Pesanan } from '../kasir/usePesanan'
import { Sheet, TombolTutup } from '../ui/Overlay'

/** Bar bawah gelap + sheet keranjang (PRD 8.2, O3-HP-Pesanan). */
export function BarKeranjang({ p, atasNama }: { p: Pesanan; atasNama: boolean }) {
  const [buka, setBuka] = useState(false)
  const [dialogNama, setDialogNama] = useState(false)
  const pakaiNama = p.mode === 'bungkus' || atasNama
  const simpan = () => (pakaiNama && !atasNama ? setDialogNama(true) : atasNama ? p.simpanNama('') : p.simpanMeja())
  return (
    <>
      <div className="gelap flex flex-none flex-col gap-2.5 rounded-t-[20px] bg-tinta px-4 pt-3 pb-4 text-white">
        <button type="button" onClick={() => setBuka(true)} className="flex w-full items-baseline justify-between text-left">
          <span className="tn text-sm font-bold text-teks-di-gelap">
            {p.judul} · {p.jumlahItem} item · <span className="underline">lihat</span>
          </span>
          <output aria-live="polite" className="tn text-[32px] leading-none font-extrabold">
            {rp(p.rincian.total)}
          </output>
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!p.bisaSimpan}
            onClick={simpan}
            className="h-14 rounded-xl border-[1.5px] border-white text-[15px] font-bold disabled:opacity-40"
          >
            {pakaiNama ? 'Simpan atas nama' : 'Simpan ke meja'}
          </button>
          <button
            type="button"
            disabled={!p.bisaBayar}
            onClick={p.bayar}
            className="h-14 rounded-xl border-[1.5px] border-marun-terang bg-marun text-[17px] font-extrabold disabled:opacity-40"
          >
            Bayar
          </button>
        </div>
      </div>
      <SheetKeranjang buka={buka} tutup={() => setBuka(false)} p={p} />
      <DialogAtasNama
        open={dialogNama}
        onClose={() => setDialogNama(false)}
        onSimpan={async (nama) => {
          setDialogNama(false)
          await p.simpanNama(nama)
        }}
      />
    </>
  )
}

function SheetKeranjang({ buka, tutup, p }: { buka: boolean; tutup: () => void; p: Pesanan }) {
  const setKeranjang = useUi((s) => s.setKeranjang)
  const bukaDetail = useUi((s) => s.bukaDetail)
  const tombol = 'flex size-12 items-center justify-center rounded-[10px] border-[1.5px] border-garis-gelap-2 text-white'
  return (
    <Sheet open={buka} onClose={tutup} label="Keranjang" sisi="bawah" className="gelap bg-tinta text-white">
      <div className="flex min-h-0 flex-col gap-1.5 overflow-auto p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{p.judul}</h2>
          <TombolTutup onClick={tutup} gelap />
        </div>
        {p.rondeLama.map(({ ronde, baris }) => (
          <div key={ronde.no}>
            <div className="flex justify-between text-xs font-bold text-teks-di-gelap">
              <span>
                Ronde {ronde.no} · tersimpan {jamWIB(ronde.dibuatPada)}
              </span>
              <span className="tn">{nf(subtotal(baris))}</span>
            </div>
            {baris.map((b) => (
              <div key={b.id} className="flex gap-2 text-sm text-teks-di-gelap">
                <span className="tn w-7">{b.qty}x</span>
                <span className="flex-1">{b.nama}</span>
                <span className="tn">{nf(b.harga * b.qty)}</span>
              </div>
            ))}
            <div className="my-1 border-t border-dashed border-garis-gelap" />
          </div>
        ))}
        <div className="text-xs font-bold text-marun-terang">
          {p.mode === 'bungkus' && !p.tagihanLama ? 'Pesanan bungkus' : `Ronde ${p.rondeLama.length + 1} · baru`}
        </div>
        {!p.baris.length && <p className="py-3 text-sm text-teks-di-gelap">Belum ada pesanan baru.</p>}
        {p.baris.map((b) => {
          const opt = ringkasPilihan(b)
          return (
            <div key={b.id} className="flex min-h-13 items-center gap-1.5 border-b border-dashed border-garis-gelap">
              <button type="button" onClick={() => bukaDetail(b.id)} className="flex flex-1 flex-col py-1 text-left">
                <span className="text-[15px] font-bold">{b.nama}</span>
                {opt && <span className="text-xs text-teks-di-gelap">{opt}</span>}
              </button>
              <button type="button" aria-label={`Kurangi ${b.nama}`} onClick={() => p.kurangi(b.id)} className={tombol}>
                <Minus aria-hidden size={18} />
              </button>
              <span aria-live="polite" className="tn w-7 text-center font-extrabold">
                {b.qty}
              </span>
              <button
                type="button"
                aria-label={`Tambah ${b.nama}`}
                onClick={() => setKeranjang({ baris: ubahQty(useUi.getState().baris, b.id, b.qty + 1) })}
                className={tombol}
              >
                <Plus aria-hidden size={18} />
              </button>
            </div>
          )
        })}
        {p.rincian.biayaBungkus > 0 && (
          <div className="flex justify-between pt-1 text-sm text-teks-di-gelap">
            <span>Biaya bungkus {p.rincian.porsi} porsi</span>
            <span className="tn">{nf(p.rincian.biayaBungkus)}</span>
          </div>
        )}
        <div className="mt-1 flex items-baseline justify-between">
          <span className="font-bold text-teks-di-gelap">Total</span>
          <span className="tn text-[32px] font-extrabold">{rp(p.rincian.total)}</span>
        </div>
        <button
          type="button"
          disabled={!p.bisaBayar}
          onClick={() => {
            tutup()
            p.bayar()
          }}
          className="tn h-15 rounded-[14px] border-[1.5px] border-marun-terang bg-marun text-lg font-extrabold disabled:opacity-40"
        >
          Bayar {rp(p.rincian.total)}
        </button>
      </div>
    </Sheet>
  )
}
