import { cx } from '@/lib/cx'

const NADA = {
  lunas: 'bg-lunas-tint text-lunas',
  batal: 'bg-batal-tint text-batal',
  belum: 'bg-belum-tint text-belum border border-belum-garis',
  netral: 'bg-segmen text-teks-isi',
  marun: 'bg-marun text-white',
}

export function Badge({ nada = 'netral', children, className }: { nada?: keyof typeof NADA; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx('tn inline-flex w-max items-center rounded-full px-2 py-0.5 text-xs font-extrabold', NADA[nada], className)}>
      {children}
    </span>
  )
}
