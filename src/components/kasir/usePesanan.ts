'use client'
import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { menu as daftarMenu, type Menu } from '@/content/menu'
import {
  buatTagihanBungkus,
  labelTagihan,
  simpanAtasNama,
  simpanKeMeja,
  toggleHabis,
} from '@/lib/aksi'
import { cetak } from '@/lib/cetak'
import { useMenuHabis, usePengaturan, useTagihanTerbuka } from '@/lib/data'
import { barisEfektifRonde, hitungBaris, jumlahItem } from '@/lib/hitung'
import { getar, useHp } from '@/lib/hooks'
import { hapusBaris, kurangiBaris, tambahMenu, urungkan, type Urungkan } from '@/lib/keranjang'
import { rp } from '@/lib/rupiah'
import type { Baris, Tagihan } from '@/lib/tipe'
import { useUi } from '@/store/ui'

/** Logika layar Pesanan, dipakai tablet dan HP (PRD 4.3 sampai 4.6). */
export function usePesanan(opsi: { atur: boolean; atasNamaId: string | null }) {
  const router = useRouter()
  const hp = useHp()
  const pengaturan = usePengaturan()
  const habis = useMenuHabis()
  const tagihanTerbuka = useTagihanTerbuka()
  const { mode, meja, baris, setKeranjang, kosongkan, tampilToast, bukaDetail } = useUi()

  const sibuk = useMemo(
    () => new Set((tagihanTerbuka ?? []).filter((t) => t.jenis === 'meja').map((t) => t.meja!)),
    [tagihanTerbuka],
  )

  /** Tagihan lama yang sedang ditambah: meja terpilih, atau atas nama dari ?tagihan= */
  const tagihanLama: Tagihan | undefined = useMemo(() => {
    if (!tagihanTerbuka) return undefined
    if (opsi.atasNamaId) return tagihanTerbuka.find((t) => t.id === opsi.atasNamaId)
    if (mode === 'makan' && meja) return tagihanTerbuka.find((t) => t.jenis === 'meja' && t.meja === meja)
    return undefined
  }, [tagihanTerbuka, opsi.atasNamaId, mode, meja])

  const modeHitung = tagihanLama?.mode ?? mode
  const rondeLama = (tagihanLama?.ronde ?? []).map((r) => ({ ronde: r, baris: barisEfektifRonde(r) }))
  const semua = [...rondeLama.flatMap((r) => r.baris), ...baris]
  const rincian = hitungBaris(semua, modeHitung)
  const rincianBaru = hitungBaris(baris, modeHitung)
  const qtyPerMenu = useMemo(() => {
    const m = new Map<string, number>()
    for (const b of baris) m.set(b.slug, (m.get(b.slug) ?? 0) + b.qty)
    return m
  }, [baris])

  const judul = opsi.atasNamaId && tagihanLama
    ? labelTagihan(tagihanLama)
    : mode === 'bungkus'
      ? 'Bungkus'
      : meja
        ? `Meja ${meja}`
        : 'Pilih meja'

  function hapusDenganUrungkan(hasil: { baris: Baris[]; urungkan: Urungkan | null }) {
    setKeranjang({ baris: hasil.baris })
    const u = hasil.urungkan
    if (u) {
      bukaDetail(null)
      tampilToast(`${u.baris.nama} dihapus`, () => setKeranjang({ baris: urungkan(useUi.getState().baris, u) }))
    }
  }

  function tambah(m: Menu): string | null {
    if (opsi.atur) {
      toggleHabis(m.slug)
      return null
    }
    if (habis?.has(m.slug)) {
      tampilToast(`${m.nama} habis hari ini`)
      return null
    }
    const h = tambahMenu(useUi.getState().baris, m)
    setKeranjang({ baris: h.baris })
    if (hp && pengaturan.getar) getar()
    return h.barisId
  }

  /** Tahan ubin: buka detail baris menu itu, tambahkan dulu bila belum ada. */
  function tahan(m: Menu) {
    if (opsi.atur || habis?.has(m.slug)) return
    const ada = [...useUi.getState().baris].reverse().find((b) => b.slug === m.slug)
    const id = ada?.id ?? tambah(m)
    if (id) bukaDetail(id)
  }

  function kurangi(id: string) {
    hapusDenganUrungkan(kurangiBaris(useUi.getState().baris, id))
  }
  function hapus(id: string) {
    hapusDenganUrungkan(hapusBaris(useUi.getState().baris, id))
  }

  function sesudahSimpan(t: Tagihan, rondeNo: number) {
    if (pengaturan.cetakTiketDapur) cetak('dapur', t.id, rondeNo)
    kosongkan()
  }

  async function simpanMeja(): Promise<boolean> {
    if (!baris.length) return false
    if (!meja) {
      tampilToast(hp ? 'Pilih meja dulu lewat tombol menu.' : 'Pilih meja dulu.')
      return false
    }
    const { tagihan, ronde } = await simpanKeMeja(meja, mode, baris)
    sesudahSimpan(tagihan, ronde.no)
    setKeranjang({ meja: null })
    tampilToast(`Meja ${meja} disimpan · ${rp(hitungBaris(barisEfektifRonde(ronde), tagihan.mode).total + 0)}`)
    return true
  }

  async function simpanNama(nama: string): Promise<boolean> {
    if (!baris.length) return false
    const { tagihan, ronde } = await simpanAtasNama(nama, mode, baris, opsi.atasNamaId ?? undefined)
    sesudahSimpan(tagihan, ronde.no)
    tampilToast(`${labelTagihan(tagihan)} disimpan · ${rp(hitungBaris(barisEfektifRonde(ronde), tagihan.mode).total)}`)
    if (opsi.atasNamaId) router.replace('/kasir')
    return true
  }

  async function bayar() {
    if (rincian.total <= 0) return
    let id: string
    if (opsi.atasNamaId && tagihanLama) {
      if (baris.length) {
        const { tagihan, ronde } = await simpanAtasNama('', mode, baris, tagihanLama.id)
        sesudahSimpan(tagihan, ronde.no)
      }
      id = tagihanLama.id
    } else if (mode === 'bungkus') {
      id = (await buatTagihanBungkus(baris)).id
      kosongkan()
    } else {
      if (!meja) {
        tampilToast(hp ? 'Pilih meja dulu lewat tombol menu.' : 'Pilih meja dulu.')
        return
      }
      if (baris.length) {
        const { tagihan, ronde } = await simpanKeMeja(meja, mode, baris)
        sesudahSimpan(tagihan, ronde.no)
        id = tagihan.id
      } else id = tagihanLama!.id
      setKeranjang({ meja: null })
    }
    router.push(`/kasir/bayar?tagihan=${id}`)
  }

  return {
    menu: daftarMenu,
    habis,
    sibuk,
    mode,
    meja,
    baris,
    judul,
    tagihanLama,
    rondeLama,
    rincian,
    rincianBaru,
    jumlahItem: jumlahItem(semua),
    qtyPerMenu,
    setMode: (m: typeof mode) => setKeranjang({ mode: m }),
    setMeja: (n: number) => setKeranjang({ mode: 'makan', meja: n }),
    tambah,
    tahan,
    kurangi,
    hapus,
    simpanMeja,
    simpanNama,
    bayar,
    bisaBayar: rincian.total > 0,
    bisaSimpan: baris.length > 0,
  }
}

export type Pesanan = ReturnType<typeof usePesanan>
