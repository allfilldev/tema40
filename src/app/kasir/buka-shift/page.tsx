'use client'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DialogNominal } from '@/components/kasir/DialogNominal'
import { PitaKuning, TombolPita } from '@/components/kasir/PitaPeringatan'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { menuBySlug } from '@/content/menu'
import { acak, teks } from '@/content/teks'
import { warung } from '@/content/warung'
import { aktifkanSemuaMenu, bukaShift, nomorShiftBerikut } from '@/lib/aksi'
import { cx } from '@/lib/cx'
import { useMenuHabis } from '@/lib/data'
import { tanggalPanjang } from '@/lib/nomor'
import { nf, rp } from '@/lib/rupiah'

/** Buka shift (S2, T-BukaShift). */
export default function BukaShift() {
  const router = useRouter()
  const habis = useMenuHabis()
  const [kasir, setKasir] = useState<string>(warung.kasir[0])
  const [modal, setModal] = useState<number>(warung.modalBawaan)
  const [nomor, setNomor] = useState<number | null>(null)
  const [nominal, setNominal] = useState(false)
  const [aktifLagi, setAktifLagi] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const tagline = useMemo(() => acak(teks.taglineBuka), [])
  const [sekarang] = useState(() => Date.now())

  useEffect(() => {
    nomorShiftBerikut().then(setNomor)
  }, [])

  const namaHabis = [...(habis ?? [])].map((s) => menuBySlug(s)?.nama).filter(Boolean)
  const lain = !warung.tombolModal.includes(modal as never)

  async function buka() {
    setSibuk(true)
    await bukaShift(kasir, modal)
    router.replace('/kasir')
  }

  return (
    <main className="flex flex-1 items-center justify-center overflow-auto p-4 lg:p-8">
      <div className="flex w-full max-w-[620px] flex-col gap-5 rounded-3xl bg-white px-5 py-6 lg:px-9 lg:py-8">
        <div>
          <p className="text-[15px] font-bold text-teks-sekunder" suppressHydrationWarning>
            {tanggalPanjang(sekarang, false)}
            {nomor ? ` · Shift ${nomor}` : ''}
          </p>
          <h1 className="mt-1.5 text-[32px] leading-tight font-extrabold tracking-tight lg:text-[40px]">{tagline}</h1>
        </div>

        <div className="flex flex-col gap-2">
          <div id="lbl-kasir" className="text-sm font-bold text-teks-sekunder">
            Kasir
          </div>
          <Segmented
            label="Kasir"
            gaya="tinta"
            opsi={warung.kasir.map((k) => ({ nilai: k, label: k }))}
            nilai={kasir}
            onChange={setKasir}
            className="w-max"
            kolom={warung.kasir.length}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-sm font-bold text-teks-sekunder">Modal kas awal di laci</div>
          <output aria-live="polite" className="tn text-[44px] leading-none font-extrabold lg:text-[56px]">
            {rp(modal)}
          </output>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {warung.tombolModal.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={modal === v}
                onClick={() => setModal(v)}
                className={cx(
                  'tn h-13 rounded-xl text-[17px] font-extrabold',
                  modal === v ? 'border-2 border-marun bg-marun-tint text-marun' : 'border-[1.5px] border-garis-input bg-white',
                )}
              >
                {nf(v)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={lain}
              onClick={() => setNominal(true)}
              className={cx(
                'h-13 rounded-xl text-[15px] font-bold',
                lain ? 'border-2 border-marun bg-marun-tint text-marun' : 'border-[1.5px] border-dashed border-garis-input bg-white',
              )}
            >
              Nominal lain
            </button>
          </div>
        </div>

        {namaHabis.length > 0 && !aktifLagi && (
          <PitaKuning
            aksi={
              <TombolPita
                onClick={async () => {
                  await aktifkanSemuaMenu()
                  setAktifLagi(true)
                }}
              >
                Aktifkan lagi
              </TombolPita>
            }
          >
            <b>{namaHabis.length} menu masih ditandai habis dari kemarin:</b> {namaHabis.join(', ')}.
          </PitaKuning>
        )}
        {aktifLagi && <p className="text-[15px] font-bold text-lunas">✓ Semua menu aktif lagi.</p>}

        <Button varian="utama" ukuran="xl" disabled={sibuk || nomor === null} onClick={buka}>
          Buka shift
        </Button>
      </div>
      <DialogNominal
        open={nominal}
        onClose={() => setNominal(false)}
        judul="Modal kas awal"
        label="Pakai nominal ini"
        onSimpan={(n) => {
          setModal(n)
          setNominal(false)
        }}
      />
    </main>
  )
}
