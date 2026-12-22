'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Minus, Printer, Trash2 } from 'lucide-react'
import { DialogAlasan } from '@/components/kasir/DialogAlasan'
import { Dialog, Sheet, TombolTutup } from '@/components/ui/Overlay'
import { Stepper } from '@/components/ui/Stepper'
import { warung } from '@/content/warung'
import { batalTagihan, kurangiItem, labelTagihan, pindahMeja } from '@/lib/aksi'
import { cetak } from '@/lib/cetak'
import { cx } from '@/lib/cx'
import { useTagihanTerbuka } from '@/lib/data'
import { barisEfektifRonde, hitungTagihan } from '@/lib/hitung'
import { useHp, useSekarang } from '@/lib/hooks'
import { menitAntara } from '@/lib/nomor'
import { ringkasPilihan } from '@/lib/pilihan'
import { nf, rp } from '@/lib/rupiah'
import type { Baris, Tagihan } from '@/lib/tipe'
import { useUi } from '@/store/ui'

type Pilihan = { meja: number } | { id: string }

/** Meja dan open bill (S6, S7, T-Meja). */
export default function Meja() {
  const hp = useHp()
  const router = useRouter()
  const sekarang = useSekarang(30_000)
  const terbuka = useTagihanTerbuka()
  const setKeranjang = useUi((s) => s.setKeranjang)
  const [sel, setSel] = useState<Pilihan | null>(null)
  const [sheetHp, setSheetHp] = useState(false)

  const daftar = useMemo(() => (terbuka ?? []).filter((t) => t.jenis !== 'bungkus'), [terbuka])
  const perMeja = useMemo(() => new Map(daftar.filter((t) => t.jenis === 'meja').map((t) => [t.meja!, t])), [daftar])
  const atasNama = daftar.filter((t) => t.jenis === 'atasNama').sort((a, b) => a.dibukaPada - b.dibukaPada)
  if (!terbuka) return null

  const totalSemua = daftar.reduce((a, t) => a + hitungTagihan(t).total, 0)
  const pilihan: Pilihan =
    sel ?? (daftar[0] ? (daftar[0].jenis === 'meja' ? { meja: daftar[0].meja! } : { id: daftar[0].id }) : { meja: 1 })
  const tagihanSel = 'id' in pilihan ? daftar.find((t) => t.id === pilihan.id) : perMeja.get(pilihan.meja)
  const mejaSel = 'meja' in pilihan ? pilihan.meja : null

  const pilih = (p: Pilihan) => {
    setSel(p)
    if (hp) setSheetHp(true)
  }

  const ringkas =
    daftar.length === 0
      ? 'Semua meja kosong.'
      : `${perMeja.size} meja${atasNama.length ? ` dan ${atasNama.length} atas nama` : ''} belum bayar · total ${rp(totalSemua)}`

  const ubin = (judul: string, t: Tagihan | undefined, aktif: boolean, onClick: () => void) => {
    const r = t ? hitungTagihan(t) : null
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={aktif}
        aria-label={t ? `${judul}, belum bayar, ${rp(r!.total)}` : `${judul}, kosong`}
        className={cx(
          'flex w-full flex-col justify-between rounded-[18px] px-4 py-3.5 text-left',
          hp ? 'h-[132px]' : 'h-40',
          t ? 'bg-belum-tint' : 'bg-white',
          aktif ? 'border-[3px] border-tinta' : t ? 'border-[1.5px] border-belum-garis' : 'border-[1.5px] border-dashed border-garis-habis',
        )}
      >
        <span className="text-[26px] leading-tight font-extrabold">{judul}</span>
        {t ? (
          <span className="flex flex-col items-start gap-0.5">
            <span className="rounded-full border border-belum-garis bg-white px-2 py-0.5 text-xs font-extrabold text-belum">Belum bayar</span>
            <span className="tn text-2xl font-extrabold">{rp(r!.total)}</span>
            <span className="tn text-sm text-belum">
              {t.ronde.length} ronde · {menitAntara(t.dibukaPada, sekarang)} mnt
            </span>
          </span>
        ) : (
          <span className="text-base text-teks-sekunder">Kosong</span>
        )}
      </button>
    )
  }

  const panel = (
    <PanelTagihan
      key={tagihanSel?.id ?? `m${mejaSel}`}
      tagihan={tagihanSel}
      meja={mejaSel}
      sekarang={sekarang}
      perMeja={perMeja}
      onPesananBaru={(n) => {
        setKeranjang({ mode: 'makan', meja: n })
        router.push('/kasir')
      }}
    />
  )

  return (
    <div className="flex min-h-0 flex-1">
      <main className="flex min-w-0 flex-1 flex-col gap-3.5 overflow-auto px-4 py-4 lg:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-extrabold">Meja</h1>
          <span className="tn text-[15px] text-teks-sekunder">{ringkas}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: warung.meja }, (_, i) => i + 1).map((n) => (
            <div key={n}>{ubin(`${n}`, perMeja.get(n), mejaSel === n, () => pilih({ meja: n }))}</div>
          ))}
        </div>
        <h2 className="mt-1.5 text-[15px] font-extrabold">Atas nama (tanpa meja)</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {atasNama.map((t) => (
            <div key={t.id}>{ubin(labelTagihan(t), t, 'id' in pilihan && pilihan.id === t.id, () => pilih({ id: t.id }))}</div>
          ))}
          <button
            type="button"
            onClick={() => {
              setKeranjang({ mode: 'bungkus', meja: null })
              router.push('/kasir')
            }}
            className={cx(
              'flex items-center justify-center rounded-[18px] border-[1.5px] border-dashed border-garis-input text-base font-bold',
              hp ? 'h-[132px]' : 'h-40',
            )}
          >
            + Pesanan atas nama
          </button>
        </div>
      </main>
      {!hp && <aside className="gelap flex w-[400px] flex-none flex-col bg-tinta text-white">{panel}</aside>}
      {hp && (
        <Sheet open={sheetHp} onClose={() => setSheetHp(false)} label="Detail meja" sisi="bawah" className="gelap bg-tinta text-white">
          <div className="flex justify-end px-4 pt-3">
            <TombolTutup gelap onClick={() => setSheetHp(false)} />
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-auto">{panel}</div>
        </Sheet>
      )}
    </div>
  )
}

function PanelTagihan({
  tagihan,
  meja,
  sekarang,
  perMeja,
  onPesananBaru,
}: {
  tagihan: Tagihan | undefined
  meja: number | null
  sekarang: number
  perMeja: Map<number, Tagihan>
  onPesananBaru: (n: number) => void
}) {
  const router = useRouter()
  const tampilToast = useUi((s) => s.tampilToast)
  const [kurangi, setKurangi] = useState<{ rondeNo: number; baris: Baris } | null>(null)
  const [qtyKurang, setQtyKurang] = useState(1)
  const [batal, setBatal] = useState(false)
  const [pindah, setPindah] = useState(false)

  if (!tagihan)
    return (
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="text-[28px] font-extrabold">Meja {meja}</div>
        <div className="flex flex-1 flex-col justify-center gap-3.5 text-center text-base text-teks-di-gelap">
          Meja ini kosong.
          <button
            type="button"
            onClick={() => meja && onPesananBaru(meja)}
            className="h-15 rounded-xl bg-marun text-[17px] font-extrabold text-white"
          >
            Pesanan baru di meja ini
          </button>
        </div>
      </div>
    )

  const r = hitungTagihan(tagihan)
  const kosong = Array.from({ length: warung.meja }, (_, i) => i + 1).filter((n) => !perMeja.has(n))
  const tambahHref = tagihan.jenis === 'meja' ? `/kasir?meja=${tagihan.meja}` : `/kasir?tagihan=${tagihan.id}`

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-5">
        <div className="text-[28px] font-extrabold">{labelTagihan(tagihan)}</div>
        <div className="tn text-sm text-teks-di-gelap">
          {tagihan.ronde.length} ronde · duduk {menitAntara(tagihan.dibukaPada, sekarang)} mnt
        </div>
        <div className="gulir-tipis flex min-h-0 flex-1 flex-col gap-1 overflow-auto border-t border-dashed border-garis-gelap pt-2.5">
          {tagihan.ronde.map((rd) => {
            const baris = barisEfektifRonde(rd)
            if (!baris.length) return null
            return (
              <div key={rd.no} className="flex flex-col">
                {tagihan.ronde.length > 1 && <div className="text-xs font-bold text-teks-di-gelap">Ronde {rd.no}</div>}
                {baris.map((b) => (
                  <div key={b.id} className="flex items-center gap-2 py-0.5 text-base">
                    <span className="min-w-0 flex-1">
                      {b.qty}x {b.nama}
                      {ringkasPilihan(b) && <span className="block text-xs text-teks-di-gelap">{ringkasPilihan(b)}</span>}
                    </span>
                    <span className="tn text-sm text-teks-di-gelap">{nf(b.qty * b.harga)}</span>
                    <button
                      type="button"
                      aria-label={`Kurangi ${b.nama}`}
                      onClick={() => {
                        setQtyKurang(1)
                        setKurangi({ rondeNo: rd.no, baris: b })
                      }}
                      className="flex size-12 flex-none items-center justify-center rounded-[10px] border-[1.5px] border-garis-gelap-2"
                    >
                      <Minus aria-hidden size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )
          })}
          {r.biayaBungkus > 0 && (
            <div className="flex justify-between text-sm text-teks-di-gelap">
              <span>Biaya bungkus {r.porsi} porsi</span>
              <span className="tn">{nf(r.biayaBungkus)}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setBatal(true)}
            className="mt-2 flex h-12 w-max items-center gap-2 rounded-xl border-[1.5px] border-batal-di-gelap px-3.5 text-sm font-bold text-batal-di-gelap"
          >
            <Trash2 aria-hidden size={16} /> Batalkan tagihan
          </button>
        </div>
        <div className="flex items-baseline justify-between border-t border-dashed border-garis-gelap pt-3">
          <span className="font-bold text-teks-di-gelap">Total</span>
          <span className="tn text-[40px] font-extrabold">{rp(r.total)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setPindah(true)} className="h-12 rounded-xl border-[1.5px] border-garis-gelap-2 text-[15px] font-bold">
            Pindah meja
          </button>
          <button
            type="button"
            onClick={() => cetak('tagihan', tagihan.id)}
            className="flex h-12 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-marun-terang text-[15px] font-bold text-marun-terang"
          >
            <Printer aria-hidden size={16} /> Cetak tagihan
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 bg-white px-5 pt-3.5 pb-5">
        <Link href={tambahHref} className="flex h-15 items-center justify-center rounded-xl border-[1.5px] border-marun text-base font-bold text-marun">
          Tambah pesanan
        </Link>
        <button
          type="button"
          onClick={() => router.push(`/kasir/bayar?tagihan=${tagihan.id}`)}
          className="h-15 rounded-xl bg-marun text-[17px] font-extrabold text-white"
        >
          Bayar
        </button>
      </div>

      <DialogAlasan
        open={!!kurangi}
        onClose={() => setKurangi(null)}
        judul={kurangi ? `Kurangi ${kurangi.baris.nama}` : ''}
        deskripsi="Ronde yang sudah disimpan tidak bisa diubah. Pengurangan dicatat beserta alasannya."
        alasan={warung.alasanKoreksi}
        labelKonfirmasi={kurangi ? `Kurangi ${qtyKurang} porsi` : ''}
        tambahan={
          kurangi && kurangi.baris.qty > 1 ? (
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-teks-sekunder">Jumlah dikurangi</span>
              <Stepper label="jumlah dikurangi" nilai={qtyKurang} min={1} max={kurangi.baris.qty} onChange={setQtyKurang} />
            </div>
          ) : null
        }
        onKonfirmasi={async (b) => {
          if (!kurangi) return
          await kurangiItem(tagihan.id, kurangi.rondeNo, kurangi.baris.id, qtyKurang, b.catatan ? `${b.alasan}: ${b.catatan}` : b.alasan)
          tampilToast(`${kurangi.baris.nama} dikurangi ${qtyKurang}`)
          setKurangi(null)
        }}
      />
      <DialogAlasan
        open={batal}
        onClose={() => setBatal(false)}
        judul={`Batalkan tagihan ${labelTagihan(tagihan)}?`}
        deskripsi="Tagihan tidak dihapus. Statusnya jadi Dibatalkan dan meja kosong lagi."
        alasan={warung.alasanBatal}
        labelKonfirmasi={`Batalkan ${rp(r.total)}`}
        onKonfirmasi={async (b) => {
          await batalTagihan(tagihan.id, b)
          setBatal(false)
          tampilToast(`${labelTagihan(tagihan)} dibatalkan`)
        }}
      />
      <Dialog open={pindah} onClose={() => setPindah(false)} label="Pindah meja" lebar={460}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Pindah {labelTagihan(tagihan)} ke</h2>
          <TombolTutup onClick={() => setPindah(false)} />
        </div>
        {kosong.length ? (
          <div className="grid grid-cols-4 gap-2">
            {kosong.map((n) => (
              <button
                key={n}
                type="button"
                onClick={async () => {
                  try {
                    await pindahMeja(tagihan.id, n)
                    tampilToast(`Pindah ke Meja ${n}`)
                  } catch (e) {
                    tampilToast(e instanceof Error ? e.message : 'Gagal pindah meja')
                  }
                  setPindah(false)
                }}
                className="tn h-14 rounded-xl border-[1.5px] border-garis-input text-xl font-extrabold"
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-teks-isi">Semua meja terisi.</p>
        )}
      </Dialog>
    </>
  )
}

