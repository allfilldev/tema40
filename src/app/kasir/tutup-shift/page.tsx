'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DialogNominal } from '@/components/kasir/DialogNominal'
import { Keypad, ketikAngka } from '@/components/kasir/Keypad'
import { Segmented } from '@/components/ui/Segmented'
import { Stepper } from '@/components/ui/Stepper'
import { acak, teks } from '@/content/teks'
import { warung } from '@/content/warung'
import { tutupShift } from '@/lib/aksi'
import { cetak } from '@/lib/cetak'
import { cx } from '@/lib/cx'
import { useKasShift, useShiftTerbuka, useTagihanTerbuka, useTransaksiShift } from '@/lib/data'
import { hitungTagihan } from '@/lib/hitung'
import { useHp, useSekarang } from '@/lib/hooks'
import { kunciLayar } from '@/lib/kunci'
import { jamWIB } from '@/lib/nomor'
import { MINUS, nf, rp } from '@/lib/rupiah'
import { dihitungPecahan, hitungLaci, labelSelisih, selisih as hitungSelisih } from '@/lib/shift'

/** Tutup shift dan selisih kas (S14, T-TutupShift). */
export default function TutupShift() {
  const router = useRouter()
  const hp = useHp()
  const sekarang = useSekarang(30_000)
  const shift = useShiftTerbuka()
  const trx = useTransaksiShift(shift?.id)
  const kas = useKasShift(shift?.id)
  const terbuka = useTagihanTerbuka()
  const [mode, setMode] = useState<'pecahan' | 'total'>('pecahan')
  const [pecahan, setPecahan] = useState<Record<string, number>>({})
  const [koin, setKoin] = useState(0)
  const [totalTeks, setTotalTeks] = useState('')
  const [dialogKoin, setDialogKoin] = useState(false)
  const [catatan, setCatatan] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const tagline = useMemo(() => acak(teks.taglineTutup), [])

  if (!shift || !trx || !kas || !terbuka) return null

  const laci = hitungLaci(shift.modalAwal, trx, kas)
  const lunas = trx.filter((t) => t.status === 'lunas')
  const penjualan = lunas.reduce((a, t) => a + t.total, 0)
  const qris = lunas.reduce((a, t) => a + t.bayar.bagianQris, 0)
  const porsi = lunas.reduce((a, t) => a + t.porsi, 0)
  const dihitung = mode === 'pecahan' ? dihitungPecahan(pecahan, koin) : Number(totalTeks || 0)
  const sudahHitung = mode === 'pecahan' ? Object.values(pecahan).some(Boolean) || koin > 0 : totalTeks !== ''
  const sel = hitungSelisih(dihitung, laci.seharusnya)
  const label = labelSelisih(sel)
  const belum = terbuka.filter((t) => t.jenis !== 'bungkus')
  const belumTotal = belum.reduce((a, t) => a + hitungTagihan(t).total, 0)

  async function tutup() {
    if (!shift || sibuk) return
    setSibuk(true)
    await tutupShift(shift.id, {
      hitung: mode === 'pecahan' ? { mode, pecahan, koin, total: dihitung } : { mode, total: dihitung },
      seharusnya: laci.seharusnya,
      selisih: sel,
      catatanSelisih: catatan.trim() || undefined,
    })
    kunciLayar()
    router.replace('/')
  }

  const baris = (kiri: string, kanan: string) => (
    <div className="flex justify-between py-0.5 text-base">
      <span className="text-teks-di-gelap">{kiri}</span>
      <span className="tn font-bold">{kanan}</span>
    </div>
  )

  const kiri = (
    <main className={cx('flex flex-col gap-2.5', hp ? 'p-4' : 'flex-1 overflow-auto px-6 py-[18px]')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">Hitung uang di laci</h1>
        <Segmented
          label="Cara hitung"
          opsi={[
            { nilai: 'pecahan', label: 'Per pecahan' },
            { nilai: 'total', label: 'Total langsung' },
          ]}
          nilai={mode}
          onChange={setMode}
          className="w-[300px]"
        />
      </div>
      {mode === 'pecahan' ? (
        <div className="grid gap-2 lg:grid-cols-2">
          {warung.pecahan.map((p) => (
            <div key={p} className="flex items-center gap-2.5 rounded-[14px] bg-white py-2 pr-2.5 pl-4">
              <span className="tn w-16 text-xl font-extrabold">{p / 1000}rb</span>
              <Stepper label={`lembar ${p / 1000}rb`} nilai={pecahan[p] ?? 0} onChange={(n) => setPecahan((x) => ({ ...x, [p]: n }))} max={999} />
              <span className="tn flex-1 text-right text-base text-teks-isi">{nf((pecahan[p] ?? 0) * p)}</span>
            </div>
          ))}
          <div className="flex items-center gap-2.5 rounded-[14px] bg-white py-2 pr-2.5 pl-4">
            <span className="w-16 text-xl font-extrabold">Koin</span>
            <button
              type="button"
              onClick={() => setDialogKoin(true)}
              className="h-12 rounded-[10px] border-[1.5px] border-garis-input px-3.5 text-[15px] font-bold"
            >
              Isi nominal
            </button>
            <span className="tn flex-1 text-right text-base text-teks-isi">{nf(koin)}</span>
          </div>
        </div>
      ) : (
        <div className="max-w-[420px]">
          <Keypad onKey={(k) => setTotalTeks((t) => ketikAngka(t, k))} tinggi={hp ? 'h-14' : 'h-16'} />
        </div>
      )}
      <div className="flex items-baseline justify-between rounded-[14px] bg-white px-4 py-3">
        <span className="text-base font-bold text-teks-sekunder">Dihitung</span>
        <output aria-live="polite" className="tn text-[40px] font-extrabold">
          {rp(dihitung)}
        </output>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[
          ['Penjualan', rp(penjualan)],
          ['Tunai', rp(laci.penjualanTunai)],
          ['QRIS', rp(qris)],
          ['Transaksi', `${lunas.length} · ${porsi} porsi`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white px-3 py-2.5">
            <div className="text-xs font-bold text-teks-sekunder">{k}</div>
            <div className="tn text-[19px] font-extrabold">{v}</div>
          </div>
        ))}
      </div>
    </main>
  )

  const kanan = (
    <aside className={cx('gelap flex flex-col gap-2 bg-tinta px-[22px] py-4 text-white', hp ? '' : 'w-[420px] flex-none overflow-auto')}>
      <div className="tn text-[15px] text-teks-di-gelap">
        Shift {shift.nomor} · {shift.kasir} · {jamWIB(shift.dibukaPada)} sampai {jamWIB(sekarang)}
      </div>
      {baris('Modal awal', nf(shift.modalAwal))}
      {baris('Penjualan tunai', nf(laci.tunaiMasuk))}
      {laci.tunaiDikembalikan > 0 && baris('Tunai dikembalikan (batal)', MINUS + nf(laci.tunaiDikembalikan))}
      {baris('Kas masuk', `+${nf(laci.kasMasuk)}`)}
      {baris('Kas keluar', MINUS + nf(laci.kasKeluar))}
      <div className="flex items-baseline justify-between border-t border-dashed border-garis-gelap pt-2.5">
        <span className="font-bold">Seharusnya di laci</span>
        <span className="tn text-[28px] font-extrabold">{rp(laci.seharusnya)}</span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="font-bold text-teks-di-gelap">Dihitung</span>
        <span className="tn text-[22px] font-extrabold">{sudahHitung ? rp(dihitung) : 'belum dihitung'}</span>
      </div>
      {sudahHitung && (
        <div
          aria-live="polite"
          className={cx(
            'rounded-2xl px-4 py-3',
            label === 'Kurang' ? 'bg-belum-tint text-belum' : label === 'Lebih' ? 'bg-lunas-tint text-lunas' : 'bg-segmen text-tinta',
          )}
        >
          <div className="text-base font-extrabold">Selisih · {label}</div>
          <div className="tn text-[44px] leading-[1.05] font-extrabold">{sel > 0 ? `+${rp(sel)}` : rp(sel)}</div>
        </div>
      )}
      <label className="flex flex-col gap-1.5 text-[13px] text-teks-di-gelap">
        Catatan selisih (opsional)
        <input
          type="text"
          maxLength={80}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Kembalian kurang 5rb ke Meja 1"
          className="h-12 rounded-[10px] border-[1.5px] border-garis-gelap-2 bg-tinta-2 px-3 text-[15px] text-white"
        />
      </label>
      <div className="flex-1" />
      <div className="text-center text-xl font-extrabold">{tagline}</div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => cetak('shift', shift.id, undefined, { dihitung: String(dihitung), catatan })}
          className="h-14 rounded-xl border-[1.5px] border-garis-gelap-2 text-[15px] font-bold"
        >
          Cetak ringkasan
        </button>
        <button
          type="button"
          disabled={!sudahHitung || sibuk}
          onClick={tutup}
          className="h-14 rounded-xl border-[1.5px] border-marun-terang bg-marun text-base font-extrabold disabled:opacity-40"
        >
          Tutup shift
        </button>
      </div>
      {!sudahHitung && <p className="text-center text-[13px] text-teks-di-gelap">Hitung uang di laci dulu.</p>}
    </aside>
  )

  return (
    <>
      {belum.length > 0 && (
        <div role="status" className="flex flex-none flex-wrap items-center gap-3 border-b border-belum-garis bg-belum-tint px-5 py-2.5">
          <span className="flex-1 text-[15px] text-belum">
            <b>
              {belum.length} meja belum bayar ({rp(belumTotal)}).
            </b>{' '}
            Bisa dibayar dulu, atau dibawa ke shift berikutnya.
          </span>
          <Link href="/kasir/meja" className="flex h-12 items-center rounded-[10px] border-[1.5px] border-belum bg-white px-3.5 text-sm font-bold text-belum">
            Lihat meja
          </Link>
        </div>
      )}
      <div className={cx('flex min-h-0 flex-1', hp && 'flex-col overflow-auto')}>
        {kiri}
        {kanan}
      </div>
      <DialogNominal
        open={dialogKoin}
        onClose={() => setDialogKoin(false)}
        judul="Jumlah koin"
        label="Pakai"
        validasi={() => null}
        onSimpan={(n) => {
          setKoin(n)
          setDialogKoin(false)
        }}
      />
    </>
  )
}
