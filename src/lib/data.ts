/** Hook data langsung dari IndexedDB (useLiveQuery), ikut berubah saat data berubah. */
'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { type Pengaturan, PENGATURAN_BAWAAN } from './tipe'

export function useMeta<T>(kunci: string): { siap: boolean; nilai: T | undefined } {
  const r = useLiveQuery(async () => ({ v: (await db().meta.get(kunci))?.nilai as T | undefined }), [kunci])
  return { siap: r !== undefined, nilai: r?.v }
}

export function usePengaturan(): Pengaturan {
  const { nilai } = useMeta<Partial<Pengaturan>>('pengaturan')
  return { ...PENGATURAN_BAWAAN, ...(nilai ?? {}) }
}

/** undefined = memuat, null = tidak ada shift terbuka */
export function useShiftTerbuka() {
  return useLiveQuery(async () => {
    const semua = await db().shift.orderBy('dibukaPada').reverse().toArray()
    return semua.find((s) => !s.ditutupPada) ?? null
  }, [])
}

export function useTagihanTerbuka() {
  return useLiveQuery(() => db().tagihan.where('status').equals('terbuka').toArray(), [])
}

export function useMenuHabis(): Set<string> | undefined {
  const r = useLiveQuery(() => db().menuStatus.toArray(), [])
  return r ? new Set(r.filter((m) => m.habis).map((m) => m.slug)) : undefined
}

export function useTransaksiShift(shiftId: string | undefined) {
  return useLiveQuery(
    () => (shiftId ? db().transaksi.where('shiftId').equals(shiftId).toArray() : []),
    [shiftId],
  )
}

export function useKasShift(shiftId: string | undefined) {
  return useLiveQuery(() => (shiftId ? db().kas.where('shiftId').equals(shiftId).toArray() : []), [shiftId])
}
