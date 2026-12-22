'use client'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download } from 'lucide-react'
import { teks } from '@/content/teks'
import { unduhCsv } from '@/lib/cadangan'
import { cx } from '@/lib/cx'
import { db } from '@/lib/db'
import { useHp } from '@/lib/hooks'
import { buatLaporan, persen } from '@/lib/laporan'
import { geserTanggal, tanggalWIB } from '@/lib/nomor'
import { nf, rp } from '@/lib/rupiah'

type Rentang = 'hari' | 'kemarin' | '7' | 'pilih'

/** Laporan (S15, T-Laporan). */
export default function Laporan() {
  const hp = useHp()
  const hariIni = tanggalWIB(Date.now())
  const [rentang, setRentang] = useState<Rentang>('hari')
  const [pilih, setPilih] = useState(hariIni)
  const [menuCsv, setMenuCsv] = useState(false)

  const [dari, sampai] =
    rentang === 'hari'
      ? [hariIni, hariIni]
      : rentang === 'kemarin'
        ? [geserTanggal(hariIni, -1), geserTanggal(hariIni, -1)]
        : rentang === '7'
          ? [geserTanggal(hariIni, -6), hariIni]
          : [pilih, pilih]

  const data = useLiveQuery(async () => {
    const d = db()
    const [trx, kas, shift] = await Promise.all([
      d.transaksi.where('tanggal').between(dari, sampai, true, true).toArray(),
      d.kas.where('tanggal').between(dari, sampai, true, true).toArray(),
      d.shift.where('tanggal').between(dari, sampai, true, true).toArray(),
    ])
    return { trx, kas, shift }
  }, [dari, sampai])

  if (!data) return null
  const l = buatLaporan(data.trx, data.kas, data.shift)
  const maks = Math.max(1, ...l.perJam.map((x) => x.total))
  const maksTerlaris = Math.max(1, ...l.terlaris.map((x) => x.qty))
  const tq = l.tunai + l.qris
  const kosong = data.trx.length === 0

  const tab = (id: Rentang, label: string) => (
    <button
      key={id}
      type="button"
      role="radio"
      aria-checked={rentang === id}
      onClick={() => setRentang(id)}
      className={cx(
        'h-12 rounded-full border-[1.5px] px-4 text-sm font-bold whitespace-nowrap',
        rentang === id ? 'border-tinta bg-tinta text-white' : 'border-garis-input bg-white',
      )}
    >
      {label}
    </button>
  )

  const kartu = (judul: string, nilai: string, sub: string) => (
    <div className="rounded-2xl bg-white px-4 py-3.5">
      <div className="text-[13px] font-bold text-teks-sekunder">{judul}</div>
      <div className="tn text-2xl leading-tight font-extrabold lg:text-[30px]">{nilai}</div>
      <div className="text-[13px] text-teks-sekunder">{sub}</div>
    </div>
  )

  return (
    <main className={cx('flex min-h-0 flex-1 flex-col gap-3 px-4 py-4 lg:px-5', hp ? 'overflow-auto' : 'overflow-hidden')}>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="flex-1 text-2xl font-extrabold">Laporan</h1>
        <div role="radiogroup" aria-label="Rentang tanggal" className="flex flex-wrap items-center gap-2">
          {tab('hari', 'Hari ini')}
          {tab('kemarin', 'Kemarin')}
          {tab('7', '7 hari')}
          {tab('pilih', 'Pilih tanggal')}
          {rentang === 'pilih' && (
            <input
              type="date"
              aria-label="Tanggal"
              value={pilih}
              max={hariIni}
              onChange={(e) => e.target.value && setPilih(e.target.value)}
              className="h-12 rounded-xl border-[1.5px] border-garis-input bg-white px-3"
            />
          )}
        </div>
        <div className="relative">
          <button
            type="button"
            aria-expanded={menuCsv}
            onClick={() => setMenuCsv((x) => !x)}
            className="flex h-12 items-center gap-1.5 rounded-xl border-[1.5px] border-tinta bg-white px-3.5 text-sm font-bold"
          >
            <Download aria-hidden size={18} /> Ekspor CSV
          </button>
          {menuCsv && (
            <div className="absolute top-14 right-0 z-20 flex w-48 flex-col gap-1 rounded-xl border border-garis bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,.12)]">
              {(['transaksi', 'item'] as const).map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => {
                    unduhCsv(j, data.trx, data.kas)
                    setMenuCsv(false)
                  }}
                  className="h-12 rounded-lg px-3 text-left font-bold hover:bg-permukaan"
                >
                  {j === 'transaksi' ? 'Transaksi' : 'Item terjual'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {kosong ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-xl font-extrabold">Belum ada data untuk tanggal ini.</p>
          <p className="text-teks-isi">Laporan terisi setelah transaksi pertama.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {kartu('Penjualan', rp(l.penjualan), `${l.jumlahTransaksi} transaksi`)}
            {kartu('Rata-rata', rp(l.rataRata), 'per transaksi')}
            {kartu('Porsi', nf(l.porsi), 'bakso dan mi ayam')}
            {kartu(
              'Selisih kas',
              l.selisih ? rp(l.selisih.nilai) : 'belum',
              l.selisih
                ? `${l.selisih.nilai < 0 ? 'kurang' : l.selisih.nilai > 0 ? 'lebih' : 'pas'}, ${l.selisih.shift.length > 1 ? `${l.selisih.shift.length} shift` : `shift ${l.selisih.shift[0]}`}`
                : 'shift belum ditutup',
            )}
          </div>
          <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="flex flex-col gap-2.5 rounded-2xl bg-white p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <h2 className="text-base font-extrabold">Penjualan per jam (ribu rupiah)</h2>
                {l.jamTeramai !== null && (
                  <span className="tn text-[13px] text-teks-sekunder">
                    Paling ramai {l.jamTeramai}.00 sampai {l.jamTeramai + 1}.00
                  </span>
                )}
              </div>
              <div className="flex min-h-[200px] flex-1 items-end gap-2" role="img" aria-label={`Grafik penjualan per jam. ${l.perJam.map((x) => `Jam ${x.jam}: ${Math.round(x.total / 1000)} ribu`).join(', ')}`}>
                {l.perJam.map((x) => {
                  const puncak = x.jam === l.jamTeramai
                  return (
                    <div key={x.jam} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <span className={cx('tn text-xs font-bold', puncak ? 'text-marun' : 'text-teks-isi')}>{nf(Math.round(x.total / 1000))}</span>
                      <div
                        className={cx('w-full rounded-t-md', puncak ? 'bg-marun' : 'bg-batang')}
                        style={{ height: `${Math.max(2, (x.total / maks) * 80)}%` }}
                      />
                      <span className="tn text-xs text-teks-sekunder">{x.jam}</span>
                    </div>
                  )
                })}
              </div>
            </section>
            <div className="flex flex-col gap-3">
              <section className="flex flex-col gap-2.5 rounded-2xl bg-white p-4">
                <h2 className="text-base font-extrabold">Tunai vs QRIS</h2>
                <div className="flex h-4 overflow-hidden rounded-full bg-segmen">
                  <div className="bg-tinta" style={{ width: `${persen(l.tunai, tq)}%` }} />
                  <div className="bg-batang-2" style={{ width: `${persen(l.qris, tq)}%` }} />
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    <b>Tunai</b> <span className="tn">{rp(l.tunai)} · {persen(l.tunai, tq)}%</span>
                  </span>
                  <span>
                    <b>QRIS</b> <span className="tn">{rp(l.qris)} · {persen(l.qris, tq)}%</span>
                  </span>
                </div>
              </section>
              <section className="flex flex-1 flex-col gap-0.5 rounded-2xl bg-white p-4">
                <h2 className="mb-1 text-base font-extrabold">Menu terlaris</h2>
                <ol>
                  {l.terlaris.map((x, i) => (
                    <li key={x.slug} className="flex min-h-10 items-center gap-2.5 border-b border-garis">
                      <span className="tn w-5 font-extrabold text-teks-sekunder">{i + 1}</span>
                      <span className="flex-1 font-bold">{x.nama}</span>
                      <span className="h-2.5 w-[100px] rounded-full bg-permukaan">
                        <span className="block h-2.5 rounded-full bg-tinta" style={{ width: `${(x.qty / maksTerlaris) * 100}%` }} />
                      </span>
                      <span className="tn w-[84px] text-right font-extrabold whitespace-nowrap">{x.qty} porsi</span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>
        </>
      )}
      <div className="flex flex-wrap justify-between gap-2 text-sm text-teks-sekunder">
        <span className="tn">
          Dibatalkan {l.dibatalkan.jumlah} transaksi ({rp(l.dibatalkan.nominal)}) · Kas keluar {rp(l.kasKeluar)} · Kas masuk {rp(l.kasMasuk)}
        </span>
        <span>{teks.batas.laporan}</span>
      </div>
    </main>
  )
}
