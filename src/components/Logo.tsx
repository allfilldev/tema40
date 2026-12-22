import { cx } from '@/lib/cx'

/** Logo All Fill Dev satu warna lewat mask (PRD 4.17). */
export function Logo({ className, terang = true }: { className?: string; terang?: boolean }) {
  return (
    <div
      role="img"
      aria-label="All Fill Dev"
      className={cx('logo-mask shrink-0', terang ? 'bg-logo-light' : 'bg-logo', className)}
    />
  )
}
