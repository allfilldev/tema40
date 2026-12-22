'use client'
import { Split, Trash2 } from 'lucide-react'
import { BATAS_CATATAN_LAIN, chipCatatan, kategoriOf, menuBySlug } from '@/content/menu'
import { useHp } from '@/lib/hooks'
import { gabungSama, pisahSatu, ubahBaris } from '@/lib/keranjang'
import { useUi } from '@/store/ui'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { Sheet, TombolTutup } from '../ui/Overlay'
import { Segmented } from '../ui/Segmented'
import { Stepper } from '../ui/Stepper'

/** Pilihan detail dan Pisah 1 porsi (S5, T-Detail). Sheet kanan di tablet, bawah di HP. */
export function SheetDetail({ onHapus }: { onHapus: (id: string) => void }) {
  const hp = useHp()
  const detailId = useUi((s) => s.detailId)
  const baris = useUi((s) => s.baris)
  const setKeranjang = useUi((s) => s.setKeranjang)
  const bukaDetail = useUi((s) => s.bukaDetail)
  const b = baris.find((x) => x.id === detailId)
  const m = b ? menuBySlug(b.slug) : undefined
  const pil = m ? kategoriOf(m.kategori).pilihan : undefined

  const tutup = () => {
    setKeranjang({ baris: gabungSama(useUi.getState().baris) })
    bukaDetail(null)
  }
  const ubah = (u: Parameters<typeof ubahBaris>[2]) => b && setKeranjang({ baris: ubahBaris(useUi.getState().baris, b.id, u) })

  return (
    <Sheet open={!!b} onClose={tutup} label="Pilihan detail" sisi={hp ? 'bawah' : 'kanan'} lebar={440} atas={hp ? 0 : 0}>
      {b && (
        <>
        <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-auto px-6 pt-5 pb-4 [&>*]:shrink-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="tn text-[22px] font-extrabold">
              {b.nama} · {b.qty} porsi
            </h2>
            <TombolTutup onClick={tutup} />
          </div>
          <button
            type="button"
            disabled={b.qty < 2}
            onClick={() => {
              const h = pisahSatu(useUi.getState().baris, b.id)
              setKeranjang({ baris: h.baris })
              bukaDetail(h.barisId)
            }}
            className="flex h-13 items-center justify-center gap-2 rounded-xl border-[1.5px] border-tinta bg-white text-base font-bold disabled:border-garis disabled:bg-permukaan disabled:text-habis-nama"
          >
            <Split aria-hidden size={20} strokeWidth={2} />
            Pisah 1 porsi
          </button>

          {pil?.mi && (
            <Grup label="Mi">
              <Segmented label="Mi" gaya="kotak" opsi={pil.mi.map((v) => ({ nilai: v, label: v }))} nilai={b.mi ?? ''} onChange={(v) => ubah({ mi: v })} />
            </Grup>
          )}
          {pil?.kuah && (
            <Grup label="Kuah">
              <Segmented label="Kuah" gaya="kotak" opsi={pil.kuah.map((v) => ({ nilai: v, label: v }))} nilai={b.kuah ?? ''} onChange={(v) => ubah({ kuah: v })} />
            </Grup>
          )}
          {pil && (
            <Grup label="Catatan cepat">
              <div className="flex flex-wrap gap-2">
                {chipCatatan.map((c) => (
                  <Chip
                    key={c}
                    label={c}
                    aktif={b.catatan.includes(c)}
                    className="h-12 px-3.5 text-sm font-semibold"
                    onClick={() => ubah({ catatan: b.catatan.includes(c) ? b.catatan.filter((x) => x !== c) : [...b.catatan, c] })}
                  />
                ))}
              </div>
            </Grup>
          )}
          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-bold text-teks-sekunder">Catatan lain (opsional)</span>
            <input
              type="text"
              maxLength={BATAS_CATATAN_LAIN}
              value={b.catatanLain ?? ''}
              onChange={(e) => ubah({ catatanLain: e.target.value || undefined })}
              placeholder="Misalnya: pentolnya dipotong"
              className="h-12 rounded-xl border-[1.5px] border-garis-input px-3.5 text-base"
            />
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold text-teks-sekunder">Jumlah porsi</span>
            <Stepper label="jumlah porsi" nilai={b.qty} min={1} onChange={(n) => ubah({ qty: n })} />
          </div>
        </div>
        <div className="flex flex-none gap-3 border-t border-garis bg-white px-6 pt-3 pb-5">
            <Button varian="batal" ukuran="lg" onClick={() => onHapus(b.id)}>
              <Trash2 aria-hidden size={20} strokeWidth={2} />
              Hapus
            </Button>
            <Button varian="utama" ukuran="lg" className="flex-1 text-[17px]" onClick={tutup}>
              Simpan
            </Button>
        </div>
        </>
      )}
    </Sheet>
  )
}

function Grup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[13px] font-bold text-teks-sekunder">{label}</div>
      {children}
    </div>
  )
}
