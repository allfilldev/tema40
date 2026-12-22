'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { useHp } from '@/lib/hooks'
import type { Batal } from '@/lib/tipe'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { Dialog, TombolTutup } from '../ui/Overlay'

/** Dialog alasan wajib: batalkan transaksi, kas, tagihan, atau kurangi item (PRD 4.6, 4.9). */
export function DialogAlasan({
  open,
  onClose,
  judul,
  deskripsi,
  alasan,
  tanyaUangKembali,
  labelKonfirmasi,
  tambahan,
  onKonfirmasi,
}: {
  open: boolean
  onClose: () => void
  judul: string
  deskripsi?: ReactNode
  alasan: readonly string[]
  tanyaUangKembali?: boolean
  labelKonfirmasi: string
  tambahan?: ReactNode
  onKonfirmasi: (b: Omit<Batal, 'pada'>) => void | Promise<void>
}) {
  const hp = useHp()
  const [pilih, setPilih] = useState('')
  const [catatan, setCatatan] = useState('')
  const [kembali, setKembali] = useState(true)
  const [sibuk, setSibuk] = useState(false)
  useEffect(() => {
    if (open) {
      setPilih('')
      setCatatan('')
      setKembali(true)
    }
  }, [open])
  const lainnya = pilih === 'Lainnya'
  const belum = !pilih ? 'Pilih alasan dulu.' : lainnya && !catatan.trim() ? 'Tulis alasannya dulu.' : ''

  return (
    <Dialog open={open} onClose={onClose} label={judul} lebar={520} bawah={hp}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="tn text-2xl font-extrabold">{judul}</h2>
          <TombolTutup onClick={onClose} />
        </div>
        {deskripsi && <p className="text-base leading-normal text-teks-isi">{deskripsi}</p>}
        {tambahan}
        <div className="flex flex-col gap-2">
          <div className="text-sm font-bold text-teks-sekunder">Alasan (wajib)</div>
          <div role="radiogroup" aria-label="Alasan" className="flex flex-wrap gap-2">
            {alasan.map((a) => (
              <Chip key={a} jenis="radio" warna="tinta" label={a} aktif={pilih === a} onClick={() => setPilih(a)} />
            ))}
          </div>
          {lainnya && (
            <input
              type="text"
              maxLength={80}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Tulis alasannya"
              aria-label="Alasan lainnya"
              className="h-12 rounded-xl border-[1.5px] border-garis-input px-3.5 text-base"
            />
          )}
        </div>
        {tanyaUangKembali && (
          <div className="flex flex-col gap-2">
            <div className="text-sm font-bold text-teks-sekunder">Uang tunai dikembalikan ke pelanggan?</div>
            <div role="radiogroup" aria-label="Uang tunai dikembalikan" className="flex gap-2">
              <Chip jenis="radio" warna="tinta" label="Ya" aktif={kembali} onClick={() => setKembali(true)} />
              <Chip jenis="radio" warna="tinta" label="Tidak" aktif={!kembali} onClick={() => setKembali(false)} />
            </div>
          </div>
        )}
        <p aria-live="polite" className="min-h-5 text-sm text-teks-sekunder">
          {belum}
        </p>
        <div className="flex flex-wrap justify-between gap-3">
          <Button varian="garis" ukuran="lg" onClick={onClose}>
            Tidak jadi
          </Button>
          <Button
            varian="batal"
            ukuran="lg"
            disabled={!!belum || sibuk}
            onClick={async () => {
              setSibuk(true)
              try {
                await onKonfirmasi({
                  alasan: pilih,
                  catatan: lainnya ? catatan.trim() : undefined,
                  uangDikembalikan: tanyaUangKembali ? kembali : undefined,
                })
              } finally {
                setSibuk(false)
              }
            }}
          >
            {labelKonfirmasi}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
