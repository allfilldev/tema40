'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Check, Printer } from 'lucide-react'
import { DialogNominal } from '@/components/kasir/DialogNominal'
import { Keypad, ketikAngka } from '@/components/kasir/Keypad'
import { Segmented } from '@/components/ui/Segmented'
import { teks } from '@/content/teks'
import { warung } from '@/content/warung'
import { bayarTagihan, kembalikanBungkus, labelTagihan } from '@/lib/aksi'
import { cetak } from '@/lib/cetak'
import { cx } from '@/lib/cx'
import { usePengaturan } from '@/lib/data'
import { db } from '@/lib/db'
import {
  bagianQrisValid,
  bagianTunaiCampur,
  bisaSelesai,
  diterima as jumlahDiterima,
  hitungTagihan,
  kembalian as hitungKembalian,
  tambahUang,
  uangPas,
} from '@/lib/hitung'
import { useHp, useSekarang } from '@/lib/hooks'
import { formatNomor, menitAntara } from '@/lib/nomor'
import { nf, rb, rp } from '@/lib/rupiah'
import type { Metode, Transaksi } from '@/lib/tipe'
import { useUi } from '@/store/ui'

export default function Halaman() {
  return (
    <Suspense>
      <Bayar />
    </Suspense>
  )
}

const LABEL_METODE: Record<Metode, string> = { tunai: 'Tunai', qris: 'QRIS', campur: 'Campur' }
type LangkahCampur = 'isi' | 'scan' | 'tunai'

/** Bayar (S8, S9, S10, O3-Tablet-Bayar, O3-HP-Bayar). */
function Bayar() {
  const router = useRouter()
  const hp = useHp()
  const id = useSearchParams().get('tagihan') ?? ''
  const tertahan = useUi((s) => s.tertahan[id])
  const dariDb = useLiveQuery(async () => (await db().tagihan.get(id)) ?? null, [id])
  const tagihan = tertahan ?? dariDb
  const pengaturan = usePengaturan()
  const sekarang = useSekarang(30_000)
  const setKeranjang = useUi((s) => s.setKeranjang)
  const setTahan = useUi((s) => s.setTahanKunci)

  const [metode, setMetode] = useState<Metode>('tunai')
  const [rincian, setRincian] = useState<number[]>([])
  const [ketik, setKetik] = useState('')
  const [langkah, setLangkah] = useState<LangkahCampur>('isi')
  const [qrisTeks, setQrisTeks] = useState('')
  const [hasil, setHasil] = useState<Transaksi | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')
  const [nominalHp, setNominalHp] = useState(false)

  // kunci otomatis ditahan saat menunggu QRIS atau overlay Lunas (PRD 4.16)
  const menungguQris = metode === 'qris' || (metode === 'campur' && langkah === 'scan')
  const tahan = menungguQris || !!hasil
  useEffect(() => {
    if (!tahan) return
    setTahan(1)
    return () => setTahan(-1)
  }, [tahan, setTahan])

  if (tagihan === undefined) return null
  if (!hasil && !sibuk && (!tagihan || tagihan.status !== 'terbuka'))
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-extrabold">Tagihan ini tidak bisa dibayar.</h1>
        <p className="text-teks-isi">Mungkin sudah lunas atau dibatalkan.</p>
        <Link href="/kasir" className="flex h-14 items-center rounded-xl bg-marun px-6 font-extrabold text-white">
          Ke layar pesanan
        </Link>
      </main>
    )

  const r = tagihan ? hitungTagihan(tagihan) : null
  const total = hasil?.total ?? r?.total ?? 0
  const bagianQris = metode === 'qris' ? total : metode === 'campur' ? Number(qrisTeks || 0) : 0
  const qrisSah = metode !== 'campur' || bagianQrisValid(total, bagianQris)
  const bagianTunai = metode === 'qris' ? 0 : metode === 'campur' ? (qrisSah ? bagianTunaiCampur(total, bagianQris) : total) : total
  const diterima = jumlahDiterima(rincian)
  const kembali = hitungKembalian(rincian, bagianTunai)
  const siap = bisaSelesai(rincian, bagianTunai) && rincian.length > 0
  const tampilTunai = metode === 'tunai' || (metode === 'campur' && langkah === 'tunai')

  const label = tagihan ? labelTagihan(tagihan) : ''
  const info = tagihan
    ? [
        `${r!.item} item`,
        tagihan.jenis !== 'bungkus' && `${tagihan.ronde.length} ronde`,
        tagihan.jenis === 'meja' && `duduk ${menitAntara(tagihan.dibukaPada, sekarang)} menit`,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  function gantiMetode(m: Metode) {
    setMetode(m)
    setRincian([])
    setKetik('')
    setQrisTeks('')
    setLangkah('isi')
    setGalat('')
  }

  async function selesai() {
    if (!tagihan || sibuk) return
    setSibuk(true)
    setGalat('')
    try {
      const trx = await bayarTagihan(tagihan.id, {
        metode,
        bagianTunai,
        bagianQris,
        rincianUang: metode === 'qris' ? [] : rincian,
        diterima: metode === 'qris' ? 0 : diterima,
        kembalian: metode === 'qris' ? 0 : kembali,
      })
      setHasil(trx)
      if (pengaturan.cetakOtomatis) cetak('struk', trx.id)
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal menyimpan pembayaran.')
    } finally {
      setSibuk(false)
    }
  }

  async function kembaliKePesanan() {
    if (tagihan?.jenis === 'bungkus') {
      const b = await kembalikanBungkus(tagihan.id)
      if (b) setKeranjang({ mode: 'bungkus', baris: b })
      router.replace('/kasir')
    } else router.back()
  }

  if (hasil) return <OverlayLunas trx={hasil} />

  const tombolUang = (
    <>
      <button
        type="button"
        onClick={() => setRincian(uangPas(bagianTunai))}
        className="tn h-16 rounded-xl border-[1.5px] border-marun bg-marun-tint text-[17px] font-extrabold text-marun"
      >
        Uang pas
      </button>
      {warung.tombolUang.map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`Tambah ${nf(n)}`}
          onClick={() => setRincian((x) => tambahUang(x, n))}
          className="tn h-16 rounded-xl border-[1.5px] border-garis-input bg-white text-[17px] font-extrabold active:bg-permukaan"
        >
          {rb(n)}
        </button>
      ))}
    </>
  )

  const tombolSelesai = (
    <button
      type="button"
      disabled={!siap || sibuk}
      onClick={selesai}
      className={cx(
        'tn rounded-[14px] text-[21px] font-extrabold',
        hp ? 'h-16' : 'h-[72px]',
        siap ? 'bg-marun text-white active:bg-marun-tekan' : 'border-[1.5px] border-garis bg-permukaan text-teks-sekunder',
      )}
    >
      {siap ? `Selesai${kembali > 0 ? ` · kembalian ${rp(kembali)}` : ''}` : 'Uang belum cukup'}
    </button>
  )

  const layarQris = (nominal: number, onMasuk: () => void, onBatal: () => void, tombolLabel: string) => (
    <>
      <div className="flex min-h-0 flex-1 items-center justify-center rounded-[18px] bg-white p-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="tn text-[28px] font-extrabold">{rp(nominal)}</div>
          <div className="flex flex-col items-center gap-1.5 rounded-2xl border-[1.5px] border-garis bg-white p-3">
            <Image src={warung.qris} alt="Kode QR contoh, bukan QRIS sungguhan" width={220} height={220} unoptimized className="size-[180px] lg:size-[220px]" />
            <div className="text-[13px] font-extrabold tracking-[0.08em]">QRIS · CONTOH</div>
          </div>
          <p className="max-w-[420px] text-[15px] leading-snug text-teks-isi">{teks.batas.qris}</p>
        </div>
      </div>
      <button type="button" onClick={onMasuk} disabled={sibuk} className="tn h-[72px] rounded-[14px] bg-marun text-[21px] font-extrabold text-white active:bg-marun-tekan">
        {tombolLabel}
      </button>
      <button type="button" onClick={onBatal} className="h-13 rounded-xl border-[1.5px] border-garis-input bg-white text-base font-bold">
        Belum masuk, kembali
      </button>
    </>
  )

  const kartuCampur = metode === 'campur' && (
    <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
      <div className="flex-1">
        <div className="text-[13px] font-bold text-teks-sekunder">1 · Bagian QRIS</div>
        <div className="tn text-[26px] font-extrabold">{rp(bagianQris)}</div>
        {langkah === 'isi' && qrisTeks && !qrisSah && (
          <div className="text-sm text-batal">Bagian QRIS harus kurang dari total {rp(total)}.</div>
        )}
      </div>
      {langkah === 'isi' && (
        <button
          type="button"
          disabled={!qrisSah || !qrisTeks}
          onClick={() => setLangkah('scan')}
          className="h-13 rounded-xl bg-marun px-4 text-[15px] font-bold text-white disabled:bg-[#D9D8DD] disabled:text-teks-sekunder"
        >
          Tampilkan QRIS
        </button>
      )}
      {langkah === 'tunai' && (
        <span className="flex items-center gap-1.5 rounded-full bg-lunas-tint px-3.5 py-2 font-extrabold text-lunas">
          <Check aria-hidden size={18} /> QRIS masuk
        </span>
      )}
    </div>
  )

  const isiCampur = metode === 'campur' && langkah === 'isi' && (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <p className="text-sm text-teks-sekunder">Isi bagian QRIS. Sisanya dibayar tunai.</p>
      <Keypad onKey={(k) => setQrisTeks((t) => ketikAngka(t, k))} tinggi={hp ? 'h-14' : 'h-16'} />
    </div>
  )

  const blokKembalian = (besar: string) => {
    const idle = rincian.length === 0
    const kurang = !idle && diterima < bagianTunai
    return (
      <div
        aria-live="polite"
        className={cx(
          'flex flex-col justify-center rounded-[20px] px-[22px] py-4',
          idle ? 'border-[1.5px] border-dashed border-[#5A4E51] bg-tinta-2' : kurang ? 'bg-belum-tint' : 'bg-tinta-2',
        )}
      >
        <div className={cx('text-lg font-bold', kurang ? 'text-belum' : 'text-teks-di-gelap')}>{kurang ? 'Uang kurang' : 'Kembalian'}</div>
        <div
          key={kembali + (kurang ? 'k' : '')}
          className={cx('tn leading-none font-extrabold motion-safe:animate-pudar', besar, idle ? 'text-teks-di-gelap' : kurang ? 'text-belum' : 'text-marun-terang')}
        >
          {kurang ? `Kurang ${rp(bagianTunai - diterima)}` : rp(kembali)}
        </div>
      </div>
    )
  }

  const opsiMetode = [
    { nilai: 'tunai' as const, label: 'Tunai' },
    { nilai: 'qris' as const, label: 'QRIS' },
    { nilai: 'campur' as const, label: 'Campur' },
  ]

  const qrisPenuh = layarQris(total, selesai, () => gantiMetode('tunai'), `Sudah masuk ${rp(total)}`)
  const qrisCampur = layarQris(bagianQris, () => setLangkah('tunai'), () => setLangkah('isi'), `QRIS masuk ${rp(bagianQris)}`)

  // ---------- HP ----------
  if (hp)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <section className="gelap flex flex-none flex-col gap-2.5 bg-tinta px-4 pt-3 pb-4 text-white">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Kembali ke pesanan" onClick={kembaliKePesanan} className="flex size-12 items-center justify-center rounded-xl border-[1.5px] border-garis-gelap-2">
              <ArrowLeft aria-hidden size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold">Bayar · {label}</h1>
              <div className="tn truncate text-xs text-teks-di-gelap">{info}</div>
            </div>
          </div>
          <div>
            <div className="text-sm font-bold text-teks-di-gelap">{metode === 'campur' && langkah === 'tunai' ? 'Sisa dibayar tunai' : 'Harus dibayar'}</div>
            <div className="tn text-[48px] leading-none font-extrabold">{rp(metode === 'campur' && langkah === 'tunai' ? bagianTunai : total)}</div>
          </div>
          {tampilTunai && (
            <>
              <div className="flex items-center justify-between border-t border-dashed border-garis-gelap pt-2">
                <div>
                  <div className="text-sm font-bold text-teks-di-gelap">Diterima</div>
                  <div className="tn text-2xl font-extrabold">{rp(diterima)}</div>
                  <div className="tn text-xs text-teks-di-gelap">{rincian.map(nf).join(' + ') || ' '}</div>
                </div>
                <button type="button" onClick={() => setRincian([])} className="h-12 rounded-xl border-[1.5px] border-garis-gelap-2 px-4 font-bold">
                  Ulang
                </button>
              </div>
              {blokKembalian('text-[64px]')}
            </>
          )}
        </section>
        <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-4 py-3">
          <Segmented label="Metode bayar" opsi={opsiMetode} nilai={metode} onChange={gantiMetode} tinggi="h-13" />
          {kartuCampur}
          {isiCampur}
          {metode === 'qris' && qrisPenuh}
          {metode === 'campur' && langkah === 'scan' && qrisCampur}
          {tampilTunai && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {tombolUang}
                <button type="button" onClick={() => setNominalHp(true)} className="h-16 rounded-xl border-[1.5px] border-dashed border-garis-input bg-white text-[15px] font-bold">
                  Nominal lain
                </button>
              </div>
              <div className="flex-1" />
              {galat && <p className="text-sm font-bold text-batal">{galat}</p>}
              {tombolSelesai}
            </>
          )}
        </main>
        <DialogNominal
          open={nominalHp}
          onClose={() => setNominalHp(false)}
          judul="Nominal lain"
          label="Tambahkan nominal"
          onSimpan={(n) => {
            setRincian((x) => tambahUang(x, n))
            setNominalHp(false)
          }}
        />
      </div>
    )

  // ---------- tablet ----------
  return (
    <div className="flex min-h-0 flex-1">
      <section className="gelap flex w-[520px] flex-none flex-col gap-4 bg-tinta px-7 py-5 text-white">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Kembali ke pesanan" onClick={kembaliKePesanan} className="flex size-12 items-center justify-center rounded-xl border-[1.5px] border-garis-gelap-2">
            <ArrowLeft aria-hidden size={20} />
          </button>
          <div>
            <h1 className="text-[22px] font-extrabold">{label}</h1>
            <div className="tn text-[13px] text-teks-di-gelap">{info}</div>
          </div>
        </div>
        <div>
          <div className="text-[15px] font-bold text-teks-di-gelap">{metode === 'campur' ? 'Sisa dibayar tunai' : 'Harus dibayar'}</div>
          <output aria-live="polite" className="tn block text-[64px] leading-[1.05] font-extrabold">
            {rp(metode === 'campur' ? bagianTunai : total)}
          </output>
          {metode === 'campur' && <div className="tn text-[15px] text-teks-di-gelap">dari total {rp(total)}</div>}
        </div>
        {tampilTunai && (
          <>
            <div className="border-t border-dashed border-garis-gelap pt-3">
              <div className="text-[15px] font-bold text-teks-di-gelap">Diterima</div>
              <div className="tn text-[40px] leading-[1.1] font-extrabold">{rp(diterima)}</div>
              <div className="tn min-h-5 text-[15px] text-teks-di-gelap">{rincian.map(nf).join(' + ')}</div>
            </div>
            <div className="flex flex-1 flex-col [&>div]:flex-1">{blokKembalian('text-[88px]')}</div>
          </>
        )}
        {!tampilTunai && (
          <p className="flex-1 text-[15px] leading-normal text-teks-di-gelap">
            QRIS statis tidak dicek otomatis. Tekan Sudah masuk hanya setelah notifikasi muncul di HP Anda.
          </p>
        )}
      </section>
      <main className="flex min-w-0 flex-1 flex-col gap-3.5 px-6 py-5">
        <Segmented label="Metode bayar" opsi={opsiMetode} nilai={metode} onChange={gantiMetode} tinggi="h-13" />
        {kartuCampur}
        {isiCampur}
        {metode === 'qris' && qrisPenuh}
        {metode === 'campur' && langkah === 'scan' && qrisCampur}
        {tampilTunai && (
          <>
            <div className="grid grid-cols-5 gap-2">{tombolUang}</div>
            <div className="flex min-h-0 flex-1 gap-3">
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex h-13 items-center justify-between rounded-xl bg-white px-3.5">
                  <span className="text-[13px] font-bold text-teks-sekunder">Nominal lain</span>
                  <span className="tn text-[22px] font-extrabold">{rp(Number(ketik || 0))}</span>
                </div>
                <Keypad onKey={(k) => setKetik((t) => ketikAngka(t, k))} tinggi="h-13" />
              </div>
              <div className="flex w-[200px] flex-col gap-2">
                <button
                  type="button"
                  disabled={!ketik}
                  onClick={() => {
                    setRincian((x) => tambahUang(x, Number(ketik)))
                    setKetik('')
                  }}
                  className="flex-1 rounded-[14px] border-[1.5px] border-tinta bg-white text-base font-bold disabled:border-garis disabled:text-habis-nama"
                >
                  Tambahkan nominal
                </button>
                <button type="button" onClick={() => setRincian([])} className="h-14 rounded-[14px] border-[1.5px] border-garis-input bg-white text-base font-bold">
                  Ulang
                </button>
              </div>
            </div>
            {galat && <p className="text-sm font-bold text-batal">{galat}</p>}
            {tombolSelesai}
          </>
        )}
      </main>
    </div>
  )
}

/** Overlay hasil Lunas, kembali otomatis 8 detik tanpa sentuhan (PRD 4.7, M5). */
function OverlayLunas({ trx }: { trx: Transaksi }) {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    const mulai = () => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => router.replace('/kasir'), 8000)
    }
    mulai()
    window.addEventListener('pointerdown', mulai)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('pointerdown', mulai)
    }
  }, [router])
  return (
    <div role="dialog" aria-modal="true" aria-label="Pembayaran lunas" className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-[18px] bg-white p-6 text-center">
      <div className="flex items-center gap-2 rounded-full bg-lunas-tint px-4 py-2 text-base font-extrabold text-lunas">
        <Check aria-hidden size={20} className="motion-safe:animate-centang" strokeWidth={3} />
        Lunas · {LABEL_METODE[trx.bayar.metode]}
      </div>
      {trx.bayar.kembalian > 0 && (
        <div aria-live="polite">
          <div className="text-base font-bold text-teks-sekunder">Kembalian</div>
          <div className="tn text-[64px] leading-[1.05] font-extrabold text-marun lg:text-[88px]">{rp(trx.bayar.kembalian)}</div>
        </div>
      )}
      <div className="tn text-[15px] text-teks-sekunder">
        {trx.label} · {formatNomor(trx.nomor)} · Total {rp(trx.total)}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => cetak('struk', trx.id)}
          className="flex h-14 items-center gap-2 rounded-xl border-[1.5px] border-garis-input bg-white px-5 text-base font-bold"
        >
          <Printer aria-hidden size={20} /> Cetak struk
        </button>
        <Link href={`/kasir/struk?trx=${trx.id}`} className="flex h-14 items-center rounded-xl border-[1.5px] border-garis-input bg-white px-5 text-base font-bold">
          Lihat struk
        </Link>
        <button type="button" data-autofocus onClick={() => router.replace('/kasir')} className="h-14 rounded-xl bg-marun px-6 text-base font-bold text-white">
          Transaksi baru
        </button>
      </div>
    </div>
  )
}
