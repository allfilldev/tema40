'use client'
import { useState } from 'react'
import { Keypad, ketikAngka } from '@/components/kasir/Keypad'
import { Chip } from '@/components/ui/Chip'
import { Segmented } from '@/components/ui/Segmented'
import { teks } from '@/content/teks'
import { warung } from '@/content/warung'
import { catatKas } from '@/lib/aksi'
import { cx } from '@/lib/cx'
import { useKasShift, useShiftTerbuka } from '@/lib/data'
import { useHp } from '@/lib/hooks'
import { jamWIB } from '@/lib/nomor'
import { MINUS, nf, rp } from '@/lib/rupiah'
import { useUi } from '@/store/ui'

/** Kas keluar dan masuk (S20, T-Kas). */
export default function KasHalaman() {
  const hp = useHp()
  const shift = useShiftTerbuka()
  const kas = useKasShift(shift?.id)
  const tampilToast = useUi((s) => s.tampilToast)
  const [jenis, setJenis] = useState<'keluar' | 'masuk'>('keluar')
  const [ketik, setKetik] = useState('')
  const [chip, setChip] = useState<string>(warung.chipKas[0])
  const [lain, setLain] = useState('')
  const [sibuk, setSibuk] = useState(false)
  if (!shift || !kas) return null

  const nominal = Number(ketik || 0)
  const keterangan = lain.trim() || chip
  const aktif = kas.filter((k) => k.status === 'aktif')
  const masuk = aktif.filter((k) => k.jenis === 'masuk').reduce((a, k) => a + k.nominal, 0)
  const keluar = aktif.filter((k) => k.jenis === 'keluar').reduce((a, k) => a + k.nominal, 0)
  const daftar = [...kas].sort((a, b) => b.pada - a.pada)

  async function simpan() {
    if (nominal <= 0 || sibuk) return
    setSibuk(true)
    try {
      await catatKas(jenis, nominal, keterangan)
      tampilToast(`Kas ${jenis} ${rp(nominal)} dicatat`)
      setKetik('')
      setLain('')
    } finally {
      setSibuk(false)
    }
  }

  const ringkasan = (
    <div className={cx('gelap flex flex-col gap-2.5 bg-tinta p-5 text-white', hp ? '' : 'w-[380px] flex-none')}>
      <div className="text-[22px] font-extrabold">Kas di shift ini</div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-tinta-2 px-3 py-2.5">
          <div className="text-[13px] text-teks-di-gelap">Masuk</div>
          <div className="tn text-[22px] font-extrabold">{rp(masuk)}</div>
        </div>
        <div className="rounded-xl bg-tinta-2 px-3 py-2.5">
          <div className="text-[13px] text-teks-di-gelap">Keluar</div>
          <div className="tn text-[22px] font-extrabold">{rp(keluar)}</div>
        </div>
      </div>
      {!hp && (
        <ul className="gulir-tipis flex min-h-0 flex-col gap-0.5 overflow-auto border-t border-dashed border-garis-gelap pt-2">
          {daftar.map((k) => (
            <li key={k.id} className="flex min-h-13 items-center gap-2.5 border-b border-dashed border-garis-gelap">
              <span className="tn w-11 text-teks-di-gelap">{jamWIB(k.pada)}</span>
              <span className="flex flex-1 flex-col">
                <span className={cx('font-bold', k.status === 'dibatalkan' && 'line-through opacity-70')}>{k.keterangan}</span>
                <span
                  className={cx(
                    'w-max rounded-full px-2 py-0.5 text-[11px] font-extrabold',
                    k.status === 'dibatalkan' ? 'bg-batal-tint text-batal' : k.jenis === 'masuk' ? 'bg-lunas-tint text-lunas' : 'bg-segmen text-teks-isi',
                  )}
                >
                  {k.status === 'dibatalkan' ? 'Dibatalkan' : k.jenis === 'masuk' ? 'Kas masuk' : 'Kas keluar'}
                </span>
              </span>
              <span className={cx('tn font-extrabold', k.status === 'dibatalkan' && 'line-through opacity-70')}>
                {k.jenis === 'masuk' ? '+' : MINUS}
                {nf(k.nominal)}
              </span>
            </li>
          ))}
          {!daftar.length && <li className="py-3 text-sm text-teks-di-gelap">Belum ada kas di shift ini.</li>}
        </ul>
      )}
      <div className="flex-1" />
      <p className="text-[13px] leading-normal text-teks-di-gelap">{teks.batas.kas}</p>
    </div>
  )

  return (
    <div className={cx('flex min-h-0 flex-1', hp && 'flex-col overflow-auto')}>
      {hp && ringkasan}
      <main className={cx('flex flex-1 gap-5', hp ? 'flex-col p-4' : 'px-6 py-5')}>
        <section className="flex flex-1 flex-col gap-3.5 rounded-[20px] bg-white p-5">
          <h1 className="text-2xl font-extrabold">Catat kas</h1>
          <Segmented
            label="Jenis kas"
            opsi={[
              { nilai: 'keluar', label: 'Kas keluar' },
              { nilai: 'masuk', label: 'Kas masuk' },
            ]}
            nilai={jenis}
            onChange={setJenis}
          />
          <output aria-live="polite" className="tn text-[48px] leading-[1.05] font-extrabold lg:text-[56px]">
            {rp(nominal)}
          </output>
          <div role="radiogroup" aria-label="Keterangan cepat" className="flex flex-wrap gap-2">
            {warung.chipKas.map((c) => (
              <Chip
                key={c}
                jenis="radio"
                warna="tinta"
                label={c}
                aktif={chip === c && !lain.trim()}
                onClick={() => {
                  setChip(c)
                  setLain('')
                  if (c === 'Tambah receh') setJenis('masuk')
                }}
              />
            ))}
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-bold text-teks-sekunder">
            Keterangan lain
            <input
              type="text"
              maxLength={60}
              value={lain}
              onChange={(e) => setLain(e.target.value)}
              placeholder="Beli sawi di pasar"
              className="h-12 rounded-xl border-[1.5px] border-garis-input px-3.5 text-base font-medium text-tinta"
            />
          </label>
          {hp && <Keypad onKey={(k) => setKetik((t) => ketikAngka(t, k))} tinggi="h-14" />}
          <button
            type="button"
            disabled={nominal <= 0 || sibuk}
            onClick={simpan}
            className="tn mt-auto h-16 rounded-[14px] bg-marun text-[19px] font-extrabold text-white active:bg-marun-tekan disabled:bg-[#D9D8DD] disabled:text-teks-sekunder"
          >
            {jenis === 'keluar' ? 'Simpan kas keluar' : 'Simpan kas masuk'} {rp(nominal)}
          </button>
        </section>
        {!hp && (
          <section className="w-[300px]">
            <Keypad onKey={(k) => setKetik((t) => ketikAngka(t, k))} tinggi="h-[66px]" />
          </section>
        )}
      </main>
      {!hp && ringkasan}
    </div>
  )
}
