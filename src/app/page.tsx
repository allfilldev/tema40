'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShowcaseCTA } from '@/components/ShowcaseCTA'
import { Button } from '@/components/ui/Button'
import { teks } from '@/content/teks'
import { warung } from '@/content/warung'
import { mulaiDenganContoh, mulaiSesi, shiftTerbuka } from '@/lib/aksi'
import { cx } from '@/lib/cx'
import { useMeta } from '@/lib/data'
import { useSekarang } from '@/lib/hooks'
import { bacaGagal, bukaKunci, JEDA_MS, MAKS_SALAH, tulisGagal } from '@/lib/kunci'
import { jamWIB, tanggalPanjang } from '@/lib/nomor'

/** Login PIN (S1, T-Login). */
export default function Login() {
  const router = useRouter()
  const sekarang = useSekarang(1000)
  const sesi = useMeta<unknown>('sesi')
  const [pin, setPin] = useState('')
  const [salah, setSalah] = useState(false)
  const [gagal, setGagal] = useState({ jumlah: 0, jedaSampai: 0 })
  const [sibuk, setSibuk] = useState<null | 'contoh' | 'kosong' | 'masuk'>(null)

  useEffect(() => setGagal(bacaGagal()), [])
  useEffect(() => {
    router.prefetch('/kasir')
    router.prefetch('/kasir/buka-shift')
  }, [router])

  const sisaJeda = Math.max(0, Math.ceil((gagal.jedaSampai - sekarang) / 1000))
  const jeda = sisaJeda > 0

  async function masuk() {
    setSibuk('masuk')
    if (!sesi.nilai) await mulaiSesi()
    bukaKunci()
    tulisGagal({ jumlah: 0, jedaSampai: 0 })
    const s = await shiftTerbuka()
    router.replace(s ? '/kasir' : '/kasir/buka-shift')
  }

  function tekan(k: string) {
    if (jeda || sibuk) return
    setSalah(false)
    if (k === '⌫') return setPin((p) => p.slice(0, -1))
    if (!/^\d$/.test(k)) return
    const p = (pin + k).slice(0, 4)
    setPin(p)
    if (p.length < 4) return
    if (p === warung.pin) {
      masuk()
      return
    }
    const jumlah = gagal.jumlah + 1
    const g = jumlah >= MAKS_SALAH ? { jumlah: 0, jedaSampai: Date.now() + JEDA_MS } : { jumlah, jedaSampai: 0 }
    setGagal(g)
    tulisGagal(g)
    setSalah(true)
    setTimeout(() => setPin(''), 350)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) tekan(e.key)
      if (e.key === 'Backspace') tekan('⌫')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function pilihAwal(jenis: 'contoh' | 'kosong') {
    setSibuk(jenis)
    if (jenis === 'contoh') await mulaiDenganContoh()
    else await mulaiSesi()
    setSibuk(null)
  }

  const judulKanan = jeda ? `Tunggu ${sisaJeda} detik` : salah ? 'PIN salah, coba lagi' : 'Masukkan PIN kasir'

  return (
    <main className="flex flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
      <section className="flex flex-col justify-between gap-6 px-5 pt-6 pb-4 lg:flex-1 lg:px-12 lg:py-10">
        <div>
          <p className="tn text-[15px] font-bold text-teks-sekunder" suppressHydrationWarning>
            {tanggalPanjang(sekarang)} · {jamWIB(sekarang)}
          </p>
          <h1 className="mt-3 text-[40px] leading-[1.05] font-extrabold tracking-tight lg:text-[56px]">{warung.nama}</h1>
          <p className="mt-3 max-w-[460px] text-lg leading-snug text-teks-isi lg:text-xl">{teks.deskripsiLogin}</p>
        </div>
        <div className="hidden max-w-[470px] flex-col gap-3 lg:flex">
          {sesi.siap && !sesi.nilai && <KartuPertama sibuk={sibuk} onPilih={pilihAwal} />}
          <ShowcaseCTA varian="login" />
        </div>
      </section>

      <section className="flex flex-col items-center justify-center gap-[18px] bg-white px-5 py-8 lg:w-[520px] lg:flex-none lg:p-8">
        <h2 aria-live="polite" className={cx('text-xl font-extrabold', salah && 'text-batal')}>
          {judulKanan}
        </h2>
        <div className={cx('flex gap-4', salah && 'motion-safe:animate-[naik_160ms]')} aria-label={`${pin.length} dari 4 angka`}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cx(
                'size-5 rounded-full border-2',
                i < pin.length ? (salah ? 'border-batal bg-batal' : 'border-tinta bg-tinta') : 'border-garis-input',
              )}
            />
          ))}
        </div>
        <div className={cx('w-full max-w-[308px]', jeda && 'pointer-events-none opacity-40')} aria-disabled={jeda}>
          <PinPad onKey={tekan} />
        </div>
        <p className="text-sm text-teks-sekunder">
          PIN demo: <b className="tn text-tinta">{warung.pin}</b>
        </p>
        <p className="max-w-[320px] text-center text-[13px] leading-snug text-teks-sekunder">{teks.batas.pin}</p>
      </section>

      <div className="flex flex-col gap-3 px-5 py-5 lg:hidden">
        {sesi.siap && !sesi.nilai && <KartuPertama sibuk={sibuk} onPilih={pilihAwal} />}
        <ShowcaseCTA varian="login" className="flex-wrap" />
      </div>
    </main>
  )
}

function PinPad({ onKey }: { onKey: (k: string) => void }) {
  const tombol = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {tombol.map((k) =>
        k === '' ? (
          <span key="kosong" />
        ) : (
          <button
            key={k}
            type="button"
            onClick={() => onKey(k)}
            aria-label={k === '⌫' ? 'Hapus angka' : `Angka ${k}`}
            className="tn h-[72px] rounded-[14px] border border-garis bg-permukaan text-[28px] font-bold active:bg-garis"
          >
            {k}
          </button>
        ),
      )}
    </div>
  )
}

function KartuPertama({ sibuk, onPilih }: { sibuk: string | null; onPilih: (j: 'contoh' | 'kosong') => void }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-white px-[18px] py-4">
      <h2 className="text-[15px] font-extrabold">Pertama kali membuka?</h2>
      <div className="grid grid-cols-2 gap-2">
        <Button varian="garisTinta" disabled={!!sibuk} onClick={() => onPilih('contoh')}>
          {sibuk === 'contoh' ? 'Menyiapkan…' : 'Mulai dengan data contoh'}
        </Button>
        <Button varian="garis" disabled={!!sibuk} onClick={() => onPilih('kosong')}>
          Mulai kosong
        </Button>
      </div>
      <p className="text-[13px] leading-snug text-teks-sekunder">
        Data contoh mengisi riwayat 14 hari supaya laporan bisa dicoba. Bisa dihapus lewat Info, Reset data demo.
      </p>
    </div>
  )
}
