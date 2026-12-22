'use client'
import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Printer, Trash2 } from 'lucide-react'
import { DialogAlasan } from '@/components/kasir/DialogAlasan'
import { PitaCadangan } from '@/components/kasir/PitaCadangan'
import { Sheet, TombolTutup } from '@/components/ui/Overlay'
import { menuBySlug } from '@/content/menu'
import { warung } from '@/content/warung'
import { batalKas, batalTransaksi } from '@/lib/aksi'
import { cetak } from '@/lib/cetak'
import { cx } from '@/lib/cx'
import { useKasShift, useShiftTerbuka, useTransaksiShift } from '@/lib/data'
import { useHp } from '@/lib/hooks'
import { formatNomor, formatNomorKas, jamWIB } from '@/lib/nomor'
import { ringkasPilihan } from '@/lib/pilihan'
import { MINUS, nf, rp } from '@/lib/rupiah'
import type { Kas, Transaksi } from '@/lib/tipe'
import { useUi } from '@/store/ui'

type Filter = 'semua' | 'tunai' | 'qris' | 'campur' | 'dibatalkan' | 'kas'
const FILTER: { id: Filter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'tunai', label: 'Tunai' },
  { id: 'qris', label: 'QRIS' },
  { id: 'campur', label: 'Campur' },
  { id: 'dibatalkan', label: 'Dibatalkan' },
  { id: 'kas', label: 'Kas' },
]
const METODE = { tunai: 'Tunai', qris: 'QRIS', campur: 'Campur' } as const

type Entri = { jenis: 'trx'; pada: number; trx: Transaksi } | { jenis: 'kas'; pada: number; kas: Kas }

/** Riwayat dan batalkan (S12, T-Riwayat, T-RiwayatBatal, T-Kosong). */
export default function Riwayat() {
  const hp = useHp()
  const shift = useShiftTerbuka()
  const trx = useTransaksiShift(shift?.id)
  const kas = useKasShift(shift?.id)
  const tampilToast = useUi((s) => s.tampilToast)
  const [filter, setFilter] = useState<Filter>('semua')
  const [selId, setSelId] = useState<string | null>(null)
  const [batal, setBatal] = useState(false)
  const [sheetHp, setSheetHp] = useState(false)

  const semua: Entri[] = useMemo(
    () =>
      [
        ...(trx ?? []).map((t) => ({ jenis: 'trx' as const, pada: t.lunasPada, trx: t })),
        ...(kas ?? []).map((k) => ({ jenis: 'kas' as const, pada: k.pada, kas: k })),
      ].sort((a, b) => b.pada - a.pada),
    [trx, kas],
  )
  if (!shift || !trx || !kas) return null

  const tersaring = semua.filter((e) => {
    if (filter === 'semua') return true
    if (filter === 'kas') return e.jenis === 'kas'
    if (filter === 'dibatalkan') return (e.jenis === 'trx' ? e.trx.status : e.kas.status) === 'dibatalkan'
    return e.jenis === 'trx' && e.trx.bayar.metode === filter && e.trx.status === 'lunas'
  })
  const idOf = (e: Entri) => (e.jenis === 'trx' ? e.trx.id : e.kas.id)
  const sel = semua.find((e) => idOf(e) === selId) ?? tersaring[0]
  const lunas = trx.filter((t) => t.status === 'lunas')
  const batalN = trx.length - lunas.length
  const penjualan = lunas.reduce((a, t) => a + t.total, 0)

  if (!semua.length)
    return (
      <>
        <PitaCadangan />
        <main className="flex flex-1 flex-col items-center justify-center gap-3.5 p-6 text-center">
          <Image src={menuBySlug('bakso-campur')!.gambar} alt="" width={140} height={140} unoptimized className="size-[140px] rounded-3xl object-cover" />
          <h1 className="text-[28px] font-extrabold">Belum ada transaksi di shift ini.</h1>
          <p className="max-w-[460px] text-[17px] leading-normal text-teks-isi">
            Transaksi yang sudah dibayar dan kas keluar masuk akan muncul di sini, terbaru di atas.
          </p>
          <Link href="/kasir" className="flex h-14 items-center rounded-xl bg-marun px-6 text-[17px] font-extrabold text-white">
            Ke layar pesanan
          </Link>
        </main>
      </>
    )

  const detail = sel && <Detail e={sel} onBatal={() => setBatal(true)} />

  return (
    <>
      <PitaCadangan />
      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-hidden px-4 py-4 lg:px-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-extrabold">Riwayat hari ini</h1>
            <span className="tn text-[15px] text-teks-sekunder">
              Shift {shift.nomor} · {trx.length} transaksi{batalN ? `, ${batalN} dibatalkan` : ''} · penjualan {rp(penjualan)}
            </span>
          </div>
          <div role="radiogroup" aria-label="Saring" className="tanpa-scrollbar flex flex-none gap-2 overflow-x-auto pb-0.5">
            {FILTER.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cx(
                  'h-12 rounded-full border-[1.5px] px-4 text-sm font-bold whitespace-nowrap',
                  filter === f.id ? 'border-tinta bg-tinta text-white' : 'border-garis-input bg-white',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <ul className="flex min-h-0 flex-col gap-1.5 overflow-auto">
            {tersaring.map((e) => {
              const id = idOf(e)
              const on = sel && idOf(sel) === id
              const r = baris(e)
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={!!on}
                    onClick={() => {
                      setSelId(id)
                      if (hp) setSheetHp(true)
                    }}
                    className={cx(
                      'grid w-full items-center gap-2 rounded-xl border-[1.5px] px-4 text-left text-[15px]',
                      hp ? 'min-h-15 grid-cols-[56px_minmax(0,1fr)_auto] py-2' : 'h-15 grid-cols-[70px_70px_minmax(0,1fr)_100px_130px_120px]',
                      on ? 'border-marun bg-marun-tint' : 'border-white bg-white',
                    )}
                  >
                    <span className="tn font-extrabold">{r.nomor}</span>
                    {!hp && <span className="tn text-teks-sekunder">{r.jam}</span>}
                    <span className="min-w-0 truncate font-bold">
                      {r.ket}
                      {hp && <span className="tn block text-xs font-medium text-teks-sekunder">{r.jam} · {r.metode}</span>}
                    </span>
                    {!hp && <span className="text-teks-sekunder">{r.metode}</span>}
                    <span className={cx('tn text-right font-extrabold', r.batal && 'text-teks-sekunder line-through')}>
                      {r.nominal}
                      {hp && <StatusLabel e={e} className="mt-0.5 block w-max justify-self-end" />}
                    </span>
                    {!hp && <StatusLabel e={e} className="justify-self-end" />}
                  </button>
                </li>
              )
            })}
            {!tersaring.length && <li className="py-6 text-center text-teks-sekunder">Tidak ada yang cocok dengan saringan ini.</li>}
          </ul>
        </main>
        {!hp && <aside className="gelap flex w-[400px] flex-none flex-col gap-2.5 bg-tinta p-5 text-white">{detail}</aside>}
        {hp && (
          <Sheet open={sheetHp} onClose={() => setSheetHp(false)} label="Detail transaksi" sisi="bawah" className="gelap bg-tinta text-white">
            <div className="flex justify-end px-4 pt-3">
              <TombolTutup gelap onClick={() => setSheetHp(false)} />
            </div>
            <div className="flex flex-col gap-2.5 overflow-auto px-5 pb-5">{detail}</div>
          </Sheet>
        )}
      </div>

      {sel && (
        <DialogAlasan
          open={batal}
          onClose={() => setBatal(false)}
          judul={`Batalkan ${baris(sel).nomor}?`}
          deskripsi={
            sel.jenis === 'trx'
              ? 'Transaksi tidak dihapus. Statusnya jadi Dibatalkan dan tidak dihitung sebagai penjualan.'
              : 'Kas tidak dihapus. Statusnya jadi Dibatalkan dan tidak dihitung saat tutup shift.'
          }
          alasan={warung.alasanBatal}
          tanyaUangKembali={sel.jenis === 'trx' && sel.trx.bayar.bagianTunai > 0}
          labelKonfirmasi={`Batalkan ${rp(sel.jenis === 'trx' ? sel.trx.total : sel.kas.nominal)}`}
          onKonfirmasi={async (b) => {
            if (sel.jenis === 'trx') await batalTransaksi(sel.trx.id, b)
            else await batalKas(sel.kas.id, b)
            setBatal(false)
            tampilToast(`${baris(sel).nomor} dibatalkan`)
          }}
        />
      )}
    </>
  )
}

function baris(e: Entri) {
  if (e.jenis === 'trx')
    return {
      nomor: formatNomor(e.trx.nomor),
      jam: jamWIB(e.trx.lunasPada),
      ket: e.trx.label,
      metode: METODE[e.trx.bayar.metode],
      nominal: nf(e.trx.total),
      batal: e.trx.status === 'dibatalkan',
    }
  return {
    nomor: formatNomorKas(e.kas.nomor),
    jam: jamWIB(e.kas.pada),
    ket: `Kas ${e.kas.jenis} · ${e.kas.keterangan}`,
    metode: 'Kas',
    nominal: (e.kas.jenis === 'keluar' ? MINUS : '') + nf(e.kas.nominal),
    batal: e.kas.status === 'dibatalkan',
  }
}

function StatusLabel({ e, className }: { e: Entri; className?: string }) {
  const batal = e.jenis === 'trx' ? e.trx.status === 'dibatalkan' : e.kas.status === 'dibatalkan'
  const [teks, gaya] = batal
    ? ['Dibatalkan', 'bg-batal-tint text-batal']
    : e.jenis === 'trx'
      ? ['Lunas', 'bg-lunas-tint text-lunas']
      : ['Kas', 'bg-segmen text-teks-isi']
  return <span className={cx('rounded-full px-2.5 py-1 text-xs font-extrabold', gaya, className)}>{teks}</span>
}

function Detail({ e, onBatal }: { e: Entri; onBatal: () => void }) {
  const r = baris(e)
  const batal = e.jenis === 'trx' ? e.trx.batal : e.kas.batal
  return (
    <>
      <div className="tn text-sm text-teks-di-gelap">
        {r.nomor} · {r.jam}
        {e.jenis === 'trx' ? ` · ${e.trx.kasir}` : ''}
      </div>
      <div className="text-[26px] font-extrabold">{r.ket}</div>
      <div className="flex flex-col gap-2 border-t border-dashed border-garis-gelap pt-2.5 text-base">
        {e.jenis === 'trx' ? (
          <>
            {e.trx.baris.map((b) => (
              <div key={b.id}>
                {b.qty}x {b.nama}
                {ringkasPilihan(b) && <span className="block text-xs text-teks-di-gelap">{ringkasPilihan(b)}</span>}
              </div>
            ))}
            {e.trx.biayaBungkus > 0 && <div>Biaya bungkus {e.trx.porsi} porsi</div>}
            {e.trx.bayar.metode === 'campur' && (
              <div className="tn text-sm text-teks-di-gelap">
                QRIS {nf(e.trx.bayar.bagianQris)} · Tunai {nf(e.trx.bayar.bagianTunai)}
              </div>
            )}
          </>
        ) : (
          <div>{e.kas.keterangan}</div>
        )}
      </div>
      {batal && (
        <div className="rounded-xl bg-batal-tint px-3 py-2.5 text-sm font-bold text-batal">
          Dibatalkan · alasan: {batal.alasan}
          {batal.catatan ? ` (${batal.catatan})` : ''}
          {batal.uangDikembalikan ? ' · uang dikembalikan' : ''}
        </div>
      )}
      <div className="flex-1" />
      <div className="flex items-baseline justify-between border-t border-dashed border-garis-gelap pt-3">
        <span className="font-bold text-teks-di-gelap">{r.metode}</span>
        <span className={cx('tn text-4xl font-extrabold', r.batal && 'line-through opacity-70')}>{r.nominal}</span>
      </div>
      {!r.batal && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onBatal}
            className="flex h-13 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-batal-di-gelap text-[15px] font-bold text-batal-di-gelap"
          >
            <Trash2 aria-hidden size={18} /> Batalkan
          </button>
          {e.jenis === 'trx' && (
            <button
              type="button"
              onClick={() => cetak('struk', e.trx.id)}
              className="flex h-13 items-center justify-center gap-1.5 rounded-xl bg-white text-[15px] font-bold text-tinta"
            >
              <Printer aria-hidden size={18} /> Cetak ulang
            </button>
          )}
        </div>
      )}
    </>
  )
}
