'use client'
import { useState } from 'react'
import { X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { teks } from '@/content/teks'
import { cx } from '@/lib/cx'
import { jamWIB } from '@/lib/nomor'
import { ringkasPilihan } from '@/lib/pilihan'
import { nf, rp } from '@/lib/rupiah'
import { subtotal } from '@/lib/hitung'
import { useUi } from '@/store/ui'
import { Segmented } from '../ui/Segmented'
import { DialogAtasNama } from './DialogAtasNama'
import { PilihMeja } from './PilihMeja'
import type { Pesanan } from './usePesanan'

/** Panel keranjang gelap 400 px (PRD 4.3). */
export function PanelKeranjang({ p, atasNama }: { p: Pesanan; atasNama: boolean }) {
  const router = useRouter()
  const detailId = useUi((s) => s.detailId)
  const bukaDetail = useUi((s) => s.bukaDetail)
  const [dialogNama, setDialogNama] = useState(false)
  const noRondeBaru = p.rondeLama.length + 1
  const kosong = !p.baris.length && !p.rondeLama.length

  return (
    <aside aria-label="Keranjang" className="gelap flex w-[400px] flex-none flex-col bg-tinta text-white">
      <div className="flex flex-col gap-2.5 border-b border-dashed border-garis-gelap px-4 pt-3.5 pb-3">
        {atasNama ? (
          <div className="flex items-center justify-between gap-2 rounded-[14px] bg-tinta-2 py-1 pr-1 pl-3">
            <span className="text-[15px] font-bold">Tambah ke tagihan atas nama</span>
            <button
              type="button"
              aria-label="Batal tambah ke tagihan ini"
              onClick={() => router.replace('/kasir')}
              className="flex size-12 items-center justify-center rounded-[10px]"
            >
              <X aria-hidden size={20} />
            </button>
          </div>
        ) : (
          <Segmented
            label="Jenis pesanan"
            gaya="gelap"
            opsi={[
              { nilai: 'makan', label: 'Makan di sini' },
              { nilai: 'bungkus', label: 'Bungkus' },
            ]}
            nilai={p.mode}
            onChange={p.setMode}
          />
        )}
        {!atasNama && p.mode === 'makan' && <PilihMeja meja={p.meja} sibuk={p.sibuk} onPilih={p.setMeja} />}
      </div>

      <div className="gulir-tipis flex min-h-0 flex-1 flex-col gap-0.5 overflow-auto px-2.5 py-3">
        <h2 className="px-2 pb-1.5 text-[22px] font-extrabold">{p.judul}</h2>

        {p.rondeLama.map(({ ronde, baris }) => (
          <div key={ronde.no} className="mb-1">
            <div className="flex justify-between px-2 py-0.5 text-xs font-bold text-teks-di-gelap">
              <span>
                Ronde {ronde.no} · tersimpan {jamWIB(ronde.dibuatPada)}
              </span>
              <span className="tn">{nf(subtotal(baris))}</span>
            </div>
            {baris.map((b) => (
              <div key={b.id} className="flex gap-2.5 px-2 py-1 text-sm text-teks-di-gelap">
                <span className="tn w-[30px]">{b.qty}x</span>
                <span className="flex-1">
                  {b.nama}
                  {ringkasPilihan(b) && <span className="block text-xs">{ringkasPilihan(b)}</span>}
                </span>
                <span className="tn">{nf(b.harga * b.qty)}</span>
              </div>
            ))}
            <div className="mx-2 my-2 border-t border-dashed border-garis-gelap" />
          </div>
        ))}

        {!kosong && (
          <div className="flex justify-between px-2 py-0.5 text-xs font-bold text-marun-terang">
            <span>
              {p.mode === 'bungkus' && !p.tagihanLama ? 'Pesanan bungkus' : `Ronde ${noRondeBaru} · baru`}
            </span>
            <span className="tn">{nf(p.rincianBaru.subtotal)}</span>
          </div>
        )}

        {p.baris.map((b) => {
          const opt = ringkasPilihan(b)
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => bukaDetail(b.id)}
              aria-label={`${b.qty} ${b.nama}${opt ? `, ${opt}` : ''}. Ketuk untuk pilihan.`}
              className={cx(
                'flex min-h-13 w-full items-start gap-2.5 rounded-[10px] px-2 py-1.5 text-left text-white',
                detailId === b.id ? 'bg-tinta-3' : 'active:bg-tinta-2',
              )}
            >
              <span className="tn w-[30px] text-base font-extrabold">{b.qty}x</span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-base font-bold">{b.nama}</span>
                {opt && <span className="text-[13px] text-teks-di-gelap">{opt}</span>}
              </span>
              <span className="tn text-base font-bold">{nf(b.harga * b.qty)}</span>
            </button>
          )
        })}

        {kosong && (
          <div className="m-auto px-2 py-6 text-center text-base leading-normal text-teks-di-gelap">
            <div className="mb-1 text-xl font-extrabold text-white">{teks.keranjangKosong}</div>
            Ketuk menu untuk mulai.
            <br />
            Ketuk baris pesanan untuk pilihan.
          </div>
        )}
        {!p.baris.length && p.rondeLama.length > 0 && (
          <p className="px-2 py-2 text-sm text-teks-di-gelap">Ketuk menu untuk menambah ronde baru.</p>
        )}

        {p.rincian.biayaBungkus > 0 && (
          <div className="flex justify-between px-2 py-1.5 text-sm text-teks-di-gelap">
            <span>Biaya bungkus {p.rincian.porsi} porsi</span>
            <span className="tn">{nf(p.rincian.biayaBungkus)}</span>
          </div>
        )}
        {p.rincian.pajak > 0 && (
          <div className="flex justify-between px-2 py-1.5 text-sm text-teks-di-gelap">
            <span>Pajak</span>
            <span className="tn">{nf(p.rincian.pajak)}</span>
          </div>
        )}
      </div>

      <div className="border-t border-dashed border-garis-gelap px-4 pt-3 pb-3.5">
        <div className="flex items-baseline justify-between">
          <span className="tn text-[15px] font-bold text-teks-di-gelap">Total · {p.jumlahItem} item</span>
          <output aria-live="polite" key={p.rincian.total} className="tn text-[40px] leading-none font-extrabold motion-safe:animate-pudar">
            {rp(p.rincian.total)}
          </output>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 bg-white px-4 pt-3 pb-4">
        <button
          type="button"
          disabled={!p.bisaSimpan}
          onClick={() => (p.mode === 'bungkus' && !atasNama ? setDialogNama(true) : atasNama ? p.simpanNama('') : p.simpanMeja())}
          className="h-15 rounded-xl border-[1.5px] border-marun bg-white text-base font-bold text-marun active:bg-marun-tint disabled:border-garis disabled:text-habis-nama"
        >
          {p.mode === 'bungkus' || atasNama ? 'Simpan atas nama' : 'Simpan ke meja'}
        </button>
        <button
          type="button"
          disabled={!p.bisaBayar}
          onClick={p.bayar}
          className="h-15 rounded-xl bg-marun text-[17px] font-extrabold text-white active:bg-marun-tekan disabled:bg-[#D9D8DD] disabled:text-teks-sekunder"
        >
          Bayar
        </button>
      </div>
      <DialogAtasNama
        open={dialogNama}
        onClose={() => setDialogNama(false)}
        onSimpan={async (nama) => {
          setDialogNama(false)
          await p.simpanNama(nama)
        }}
      />
    </aside>
  )
}
