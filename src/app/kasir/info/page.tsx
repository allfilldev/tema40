'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { PitaKuning } from '@/components/kasir/PitaPeringatan'
import { type InfoCadang } from '@/components/kasir/PitaCadangan'
import { TogglePengaturan } from '@/components/kasir/TogglePengaturan'
import { ShowcaseCTA } from '@/components/ShowcaseCTA'
import { Button } from '@/components/ui/Button'
import { Dialog, TombolTutup } from '@/components/ui/Overlay'
import { teks } from '@/content/teks'
import { resetSemua } from '@/lib/aksi'
import { bacaCadangan, pulihkan, unduhCadangan, unduhCsv, type HasilBaca } from '@/lib/cadangan'
import { useMeta } from '@/lib/data'
import { db } from '@/lib/db'
import { useHp, useSekarang } from '@/lib/hooks'
import { kunciLayar } from '@/lib/kunci'
import { infoPenyimpanan } from '@/lib/penyimpanan'
import { useUi } from '@/store/ui'

/** Info dan data (S16, T-Info). */
export default function Info() {
  const hp = useHp()
  const router = useRouter()
  const sekarang = useSekarang(60_000)
  const cadang = useMeta<InfoCadang>('terakhirCadang')
  const persistMeta = useMeta<boolean | null>('persist')
  const tampilToast = useUi((s) => s.tampilToast)
  const statusSimpan = useUi((s) => s.statusSimpan)
  const [simpan, setSimpan] = useState<{ persisted: boolean | null; terpakaiMB: number | null }>({ persisted: null, terpakaiMB: null })
  const [baca, setBaca] = useState<HasilBaca | null>(null)
  const [reset, setReset] = useState<0 | 1 | 2>(0)
  const [ketikReset, setKetikReset] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    infoPenyimpanan().then(setSimpan)
  }, [cadang.nilai])

  const hari = cadang.nilai ? Math.floor((sekarang - cadang.nilai.pada) / 86_400_000) : null
  const teksCadang = cadang.nilai
    ? `Terakhir dicadangkan: ${hari === 0 ? 'hari ini' : `${hari} hari lalu`} · ${cadang.nilai.transaksi} transaksi`
    : 'Terakhir dicadangkan: Belum pernah'
  const ditolak = simpan.persisted === false || persistMeta.nilai === false
  const mb = simpan.terpakaiMB !== null ? simpan.terpakaiMB.toLocaleString('id-ID', { maximumFractionDigits: 1 }) : null

  async function ekspor(jenis: 'transaksi' | 'item') {
    const [trx, kas] = await Promise.all([db().transaksi.toArray(), db().kas.toArray()])
    unduhCsv(jenis, trx, kas)
  }

  const tombolKecil = 'h-12 rounded-xl border-[1.5px] border-garis-input bg-white px-3.5 text-sm font-bold'

  return (
    <main className="grid min-h-0 flex-1 gap-3.5 overflow-auto px-4 py-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:px-5 lg:py-[18px]">
      <div className="flex flex-col gap-3">
        <section className="flex flex-col gap-3 rounded-[18px] bg-white p-[18px]">
          <h1 className="text-[22px] font-extrabold">Data</h1>
          <PitaKuning>
            <b>{teks.batas.data}</b> {teks.batas.dataLanjut}
          </PitaKuning>
          {statusSimpan === 'tanpaSimpan' && (
            <p className="rounded-xl bg-batal-tint px-3 py-2 text-sm font-bold text-batal">Mode tanpa simpan aktif. Data hilang saat tab ditutup.</p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-extrabold">Cadangkan</div>
              <div className="tn text-sm text-teks-sekunder">{teksCadang}</div>
            </div>
            <Button
              varian="utama"
              className="font-extrabold"
              onClick={async () => {
                const n = await unduhCadangan()
                tampilToast(`Cadangan diunduh · ${n} transaksi`)
              }}
            >
              Unduh cadangan
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-extrabold">Pulihkan</div>
              <div className="text-sm text-teks-sekunder">Dari file cadangan. Data di perangkat ini akan diganti.</div>
            </div>
            <Button varian="garisTinta" onClick={() => file.current?.click()}>
              Pilih file
            </Button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                setBaca(bacaCadangan(await f.text()))
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-extrabold">Ekspor CSV</div>
              <div className="text-sm text-teks-sekunder">Untuk Excel atau Google Sheets</div>
            </div>
            <button type="button" className={tombolKecil} onClick={() => ekspor('transaksi')}>
              Transaksi
            </button>
            <button type="button" className={tombolKecil} onClick={() => ekspor('item')}>
              Item terjual
            </button>
          </div>
          <p className="tn text-[13px] text-teks-sekunder">
            Penyimpanan permanen: {simpan.persisted ? 'diizinkan browser' : simpan.persisted === false ? 'belum diizinkan browser' : 'tidak diketahui'}
            {mb !== null && ` · terpakai sekitar ${mb} MB`}
          </p>
          {ditolak && <p className="text-[13px] font-bold text-belum">{teks.batas.persistDitolak}</p>}
        </section>
        <section className="flex flex-col rounded-[18px] bg-white px-[18px] py-3.5">
          <h2 className="mb-1 text-lg font-extrabold">Pengaturan</h2>
          <TogglePengaturan kunci="cetakOtomatis" />
          <TogglePengaturan kunci="cetakTiketDapur" />
          <TogglePengaturan kunci="kunciOtomatis" garis={hp} />
          {hp && <TogglePengaturan kunci="getar" garis={false} />}
        </section>
      </div>
      <div className="flex flex-col gap-3">
        <ShowcaseCTA varian="info" />
        <section className="rounded-[18px] bg-white px-[18px] py-4">
          <h2 className="mb-1.5 text-lg font-extrabold">Batas aplikasi ini</h2>
          <ul className="list-disc pl-[18px] text-sm leading-relaxed text-teks-isi">
            {teks.batasAplikasi.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
        <section className="flex items-center gap-3 rounded-[18px] bg-white px-[18px] py-3.5">
          <div className="flex-1">
            <div className="font-extrabold">Reset data demo</div>
            <div className="text-[13px] text-teks-sekunder">Hapus semua transaksi di perangkat ini</div>
          </div>
          <Button varian="batal" ukuran="sm" onClick={() => setReset(1)}>
            <Trash2 aria-hidden size={18} /> Reset
          </Button>
        </section>
      </div>

      <Dialog open={!!baca} onClose={() => setBaca(null)} label="Pulihkan data" lebar={500} bawah={hp}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">Pulihkan data</h2>
            <TombolTutup onClick={() => setBaca(null)} />
          </div>
          {baca && !baca.ok && <p className="rounded-xl bg-batal-tint p-3 font-bold text-batal">{baca.pesan}</p>}
          {baca?.ok && (
            <>
              <dl className="tn grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
                <dt className="text-teks-sekunder">Warung</dt>
                <dd className="font-bold">{baca.cadangan.warung}</dd>
                <dt className="text-teks-sekunder">Rentang</dt>
                <dd className="font-bold">
                  {baca.ringkasan.dari ? `${baca.ringkasan.dari} sampai ${baca.ringkasan.sampai}` : 'tanpa transaksi'}
                </dd>
                <dt className="text-teks-sekunder">Transaksi</dt>
                <dd className="font-bold">{baca.ringkasan.transaksi}</dd>
                <dt className="text-teks-sekunder">Shift</dt>
                <dd className="font-bold">{baca.ringkasan.shift}</dd>
              </dl>
              <p className="text-teks-isi">Semua data di perangkat ini akan diganti dengan isi file ini.</p>
              <div className="flex justify-between gap-3">
                <Button varian="garis" onClick={() => setBaca(null)}>
                  Tidak jadi
                </Button>
                <Button
                  varian="batal"
                  disabled={sibuk}
                  onClick={async () => {
                    if (!baca.ok) return
                    setSibuk(true)
                    await pulihkan(baca.cadangan)
                    setSibuk(false)
                    setBaca(null)
                    tampilToast(`Data dipulihkan · ${baca.ringkasan.transaksi} transaksi`)
                  }}
                >
                  Ganti semua data di perangkat ini
                </Button>
              </div>
            </>
          )}
        </div>
      </Dialog>

      <Dialog open={reset > 0} onClose={() => setReset(0)} label="Reset data demo" lebar={480} bawah={hp}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">Reset data demo?</h2>
            <TombolTutup onClick={() => setReset(0)} />
          </div>
          {reset === 1 ? (
            <>
              <p className="text-teks-isi">
                Semua shift, transaksi, kas, meja terbuka, dan pengaturan di perangkat ini akan dihapus. Unduh cadangan dulu bila perlu.
              </p>
              <div className="flex justify-between gap-3">
                <Button varian="garis" onClick={() => setReset(0)}>
                  Tidak jadi
                </Button>
                <Button varian="batal" onClick={() => setReset(2)}>
                  Lanjut
                </Button>
              </div>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-bold text-teks-sekunder">Ketik RESET untuk menghapus semua data</span>
                <input
                  data-autofocus
                  value={ketikReset}
                  onChange={(e) => setKetikReset(e.target.value)}
                  autoCapitalize="characters"
                  className="h-13 rounded-xl border-[1.5px] border-garis-input px-3.5 text-lg"
                />
              </label>
              <div className="flex justify-between gap-3">
                <Button varian="garis" onClick={() => setReset(0)}>
                  Tidak jadi
                </Button>
                <Button
                  varian="batal"
                  disabled={ketikReset.trim() !== 'RESET' || sibuk}
                  onClick={async () => {
                    setSibuk(true)
                    await resetSemua()
                    useUi.setState({ baris: [], meja: null, mode: 'makan', detailId: null })
                    kunciLayar()
                    router.replace('/')
                  }}
                >
                  <Trash2 aria-hidden size={18} /> Hapus semua data
                </Button>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </main>
  )
}
