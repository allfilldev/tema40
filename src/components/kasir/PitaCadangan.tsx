'use client'
import { unduhCadangan } from '@/lib/cadangan'
import { useMeta } from '@/lib/data'
import { useSekarang } from '@/lib/hooks'

export interface InfoCadang {
  pada: number
  transaksi: number
}

/** Pita pengingat cadangan bila lebih dari 7 hari atau belum pernah (PRD 4.9). */
export function PitaCadangan() {
  const { siap, nilai } = useMeta<InfoCadang>('terakhirCadang')
  const sekarang = useSekarang(60_000)
  if (!siap) return null
  const hari = nilai ? Math.floor((sekarang - nilai.pada) / 86_400_000) : null
  if (hari !== null && hari <= 7) return null
  return (
    <div role="status" className="flex flex-none items-center gap-3 border-b border-belum-garis bg-belum-tint px-4 py-2">
      <span className="flex-1 text-sm text-belum">
        <b>{hari === null ? 'Belum pernah dicadangkan.' : `Belum dicadangkan ${hari} hari.`}</b> Data hanya ada di browser perangkat ini.
      </span>
      <button
        type="button"
        onClick={() => unduhCadangan()}
        className="h-12 rounded-[10px] border-[1.5px] border-belum bg-white px-3.5 text-sm font-bold text-belum"
      >
        Cadangkan
      </button>
    </div>
  )
}
