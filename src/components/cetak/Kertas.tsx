/** Isi kertas 58 mm: struk, tagihan, tiket dapur, ringkasan shift (PRD 4.10, 4.12). Hitam putih, tanpa gambar. */
import type { ReactNode } from 'react'
import { warung } from '@/content/warung'
import { labelTagihan } from '@/lib/aksi'
import { barisEfektif, barisEfektifRonde, hitungTagihan } from '@/lib/hitung'
import { formatNomor, jamWIB, tanggalPendek } from '@/lib/nomor'
import { ringkasPilihan } from '@/lib/pilihan'
import { nf } from '@/lib/rupiah'
import type { RingkasLaci } from '@/lib/shift'
import { labelSelisih } from '@/lib/shift'
import type { Baris, Shift, Tagihan, Transaksi } from '@/lib/tipe'

function Garis() {
  return <div className="my-1 border-t border-dashed border-current opacity-60" />
}

function Baris2({ kiri, kanan, tebal, besar }: { kiri: ReactNode; kanan: ReactNode; tebal?: boolean; besar?: boolean }) {
  return (
    <div className={`flex justify-between gap-2 ${tebal ? 'font-extrabold' : ''} ${besar ? 'text-[1.2em]' : ''}`}>
      <span>{kiri}</span>
      <span className="tn whitespace-nowrap">{kanan}</span>
    </div>
  )
}

export function KertasBingkai({ children, judul }: { children: ReactNode; judul?: string }) {
  return (
    <div className="kertas-wadah flex flex-col items-center gap-2">
      {judul && <div className="cetak-sembunyi text-[13px] font-bold text-teks-sekunder">{judul}</div>}
      <div className="kertas flex w-[290px] flex-col gap-1.5 rounded bg-white px-4 py-[18px] text-[13px] leading-normal text-tinta">
        {children}
      </div>
    </div>
  )
}

function Kepala() {
  return (
    <>
      <div className="text-center text-[15px] font-extrabold">{warung.nama.toUpperCase()}</div>
      <div className="text-center text-[11px] opacity-80">
        {warung.alamat} · {warung.telp}
      </div>
      <Garis />
    </>
  )
}

function DaftarItem({ baris }: { baris: Baris[] }) {
  return (
    <>
      {baris.map((b) => {
        const opt = ringkasPilihan(b)
        return (
          <div key={b.id} className="flex justify-between gap-2">
            <span>
              {b.qty}x {b.nama}
              {opt && <span className="block pl-2 text-[11px] opacity-80">{opt}</span>}
            </span>
            <span className="tn">{nf(b.harga * b.qty)}</span>
          </div>
        )
      })}
    </>
  )
}

const LABEL_METODE = { tunai: 'Tunai', qris: 'QRIS', campur: 'Campur' } as const

export function IsiStruk({ trx }: { trx: Transaksi }) {
  const b = trx.bayar
  return (
    <>
      <Kepala />
      <Baris2 kiri={`${formatNomor(trx.nomor)} · ${trx.label}`} kanan={`${tanggalPendek(trx.lunasPada)} ${jamWIB(trx.lunasPada)}`} />
      <div className="text-xs">Kasir: {trx.kasir}</div>
      {trx.status === 'dibatalkan' && <div className="text-center font-extrabold">*** DIBATALKAN ***</div>}
      <Garis />
      <DaftarItem baris={trx.baris} />
      <Garis />
      <Baris2 kiri="Subtotal" kanan={nf(trx.subtotal)} />
      {trx.biayaBungkus > 0 && <Baris2 kiri={`Biaya bungkus ${trx.porsi} porsi`} kanan={nf(trx.biayaBungkus)} />}
      {trx.pajak > 0 && <Baris2 kiri={`Pajak ${warung.pajak.label}`} kanan={nf(trx.pajak)} />}
      <Baris2 kiri="TOTAL" kanan={nf(trx.total)} tebal besar />
      <Garis />
      {b.bagianQris > 0 && <Baris2 kiri="QRIS" kanan={nf(b.bagianQris)} />}
      {b.metode !== 'qris' && <Baris2 kiri="Tunai" kanan={nf(b.diterima)} />}
      {b.metode !== 'qris' && <Baris2 kiri="Kembalian" kanan={nf(b.kembalian)} tebal />}
      {b.metode === 'qris' && <div className="text-xs">Metode: {LABEL_METODE[b.metode]}</div>}
      <Garis />
      <div className="text-center text-xs">{warung.penutupStruk}</div>
    </>
  )
}

/** Struk tanpa pembayaran untuk tagihan terbuka (Cetak tagihan, PRD 4.6). */
export function IsiTagihan({ tagihan, sekarang }: { tagihan: Tagihan; sekarang: number }) {
  const r = hitungTagihan(tagihan)
  return (
    <>
      <Kepala />
      <div className="text-center text-base font-extrabold">TAGIHAN</div>
      <Baris2 kiri={labelTagihan(tagihan)} kanan={`${tanggalPendek(sekarang)} ${jamWIB(sekarang)}`} />
      <Garis />
      <DaftarItem baris={barisEfektif(tagihan.ronde)} />
      <Garis />
      <Baris2 kiri="Subtotal" kanan={nf(r.subtotal)} />
      {r.biayaBungkus > 0 && <Baris2 kiri={`Biaya bungkus ${r.porsi} porsi`} kanan={nf(r.biayaBungkus)} />}
      {r.pajak > 0 && <Baris2 kiri={`Pajak ${warung.pajak.label}`} kanan={nf(r.pajak)} />}
      <Baris2 kiri="TOTAL" kanan={nf(r.total)} tebal besar />
      <Garis />
      <div className="text-center text-xs">Belum dibayar</div>
    </>
  )
}

export function IsiDapur({ tagihan, rondeNo, kasir }: { tagihan: Tagihan; rondeNo?: number; kasir?: string }) {
  const ronde = tagihan.ronde.find((r) => r.no === rondeNo) ?? tagihan.ronde[tagihan.ronde.length - 1]
  if (!ronde) return null
  const judul =
    tagihan.jenis === 'meja'
      ? `MEJA ${tagihan.meja} · RONDE ${ronde.no}`
      : tagihan.jenis === 'atasNama'
        ? `${tagihan.mode === 'bungkus' ? 'BUNGKUS' : 'MAKAN'} · A.n. ${tagihan.atasNama}`
        : 'BUNGKUS'
  return (
    <>
      <div className="text-[22px] leading-tight font-extrabold">{judul}</div>
      <div className="tn text-xs">
        {jamWIB(ronde.dibuatPada)}
        {kasir ? ` · ${kasir}` : ''}
      </div>
      <Garis />
      {barisEfektifRonde(ronde).map((b) => {
        const opt = ringkasPilihan(b)
        return (
          <div key={b.id} className="mt-1">
            <div className="text-lg font-extrabold">
              {b.qty}x {b.nama.toUpperCase()}
            </div>
            {opt && <div className="text-sm">{opt}</div>}
          </div>
        )
      })}
      <Garis />
      <div className="text-xs opacity-80">Tanpa harga. Hanya ronde baru.</div>
    </>
  )
}

export function IsiShift({
  shift,
  laci,
  dihitung,
  penjualan,
  qris,
  jumlah,
  porsi,
  dibatalkan,
}: {
  shift: Shift
  laci: RingkasLaci
  dihitung: number
  penjualan: number
  qris: number
  jumlah: number
  porsi: number
  dibatalkan: number
}) {
  const s = dihitung - laci.seharusnya
  return (
    <>
      <Kepala />
      <div className="text-center text-base font-extrabold">RINGKASAN SHIFT</div>
      <Baris2 kiri={`Shift ${shift.nomor} · ${shift.kasir}`} kanan={tanggalPendek(shift.dibukaPada)} />
      <div className="tn text-xs">
        {jamWIB(shift.dibukaPada)} sampai {jamWIB(shift.ditutupPada ?? Date.now())}
      </div>
      <Garis />
      <Baris2 kiri="Penjualan" kanan={nf(penjualan)} tebal />
      <Baris2 kiri="Transaksi" kanan={`${jumlah} · ${porsi} porsi`} />
      <Baris2 kiri="Tunai" kanan={nf(laci.penjualanTunai)} />
      <Baris2 kiri="QRIS" kanan={nf(qris)} />
      <Baris2 kiri="Dibatalkan" kanan={String(dibatalkan)} />
      <Garis />
      <Baris2 kiri="Modal awal" kanan={nf(laci.modalAwal)} />
      <Baris2 kiri="Penjualan tunai" kanan={nf(laci.tunaiMasuk)} />
      {laci.tunaiDikembalikan > 0 && <Baris2 kiri="Tunai dikembalikan" kanan={nf(-laci.tunaiDikembalikan)} />}
      <Baris2 kiri="Kas masuk" kanan={`+${nf(laci.kasMasuk)}`} />
      <Baris2 kiri="Kas keluar" kanan={nf(-laci.kasKeluar)} />
      <Baris2 kiri="Seharusnya di laci" kanan={nf(laci.seharusnya)} tebal />
      <Baris2 kiri="Dihitung" kanan={nf(dihitung)} />
      <Baris2 kiri={`Selisih · ${labelSelisih(s)}`} kanan={nf(s)} tebal besar />
      {shift.catatanSelisih && <div className="text-xs">Catatan: {shift.catatanSelisih}</div>}
    </>
  )
}
