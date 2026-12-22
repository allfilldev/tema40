'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cx } from '@/lib/cx'

const FOKUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/** Fokus masuk ke panel, Tab berputar di dalam, Esc menutup, fokus kembali ke pemicu (PRD 11). */
function useFokus(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const tutupRef = useRef(onClose)
  tutupRef.current = onClose
  useEffect(() => {
    if (!open) return
    const pemicu = document.activeElement as HTMLElement | null
    const el = ref.current
    const pertama = el?.querySelector<HTMLElement>('[data-autofocus]') ?? el?.querySelector<HTMLElement>(FOKUSABLE)
    pertama?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        tutupRef.current()
      }
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>(FOKUSABLE)].filter((x) => x.offsetParent !== null)
        if (!f.length) return
        const a = f[0]
        const z = f[f.length - 1]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          z.focus({ preventScroll: true })
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault()
          a.focus({ preventScroll: true })
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (pemicu && document.contains(pemicu)) pemicu.focus({ preventScroll: true })
    }
  }, [open])
  return ref
}

function Latar({ onClose, label }: { onClose: () => void; label: string }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`Tutup ${label}`}
      onClick={onClose}
      className="absolute inset-0 bg-[rgba(28,18,20,.6)] motion-safe:animate-pudar"
    />
  )
}

export function TombolTutup({ onClick, label = 'Tutup', gelap }: { onClick: () => void; label?: string; gelap?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cx(
        'flex size-12 shrink-0 items-center justify-center rounded-xl border-[1.5px]',
        gelap ? 'border-garis-gelap-2 text-white' : 'border-garis-input bg-white text-tinta',
      )}
    >
      <X aria-hidden size={20} strokeWidth={2} />
    </button>
  )
}

/** Sheet dari kanan (tablet) atau bawah (HP). Posisi absolut di dalam bingkai aplikasi. */
export function Sheet({
  open,
  onClose,
  label,
  sisi = 'kanan',
  lebar = 440,
  atas = 0,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  label: string
  sisi?: 'kanan' | 'bawah'
  lebar?: number
  atas?: number
  children: ReactNode
  className?: string
}) {
  const ref = useFokus(open, onClose)
  if (!open) return null
  return (
    <div className="absolute inset-0 z-40 overflow-clip" style={{ top: atas }}>
      <Latar onClose={onClose} label={label} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx(
          'absolute flex flex-col bg-white shadow-[0_8px_24px_rgba(0,0,0,.12)]',
          sisi === 'kanan'
            ? 'top-0 right-0 bottom-0 rounded-l-[20px] motion-safe:animate-masuk-kanan'
            : 'right-0 bottom-0 left-0 max-h-[88%] rounded-t-[20px] motion-safe:animate-masuk-bawah',
          className,
        )}
        style={sisi === 'kanan' ? { width: lebar, maxWidth: '100%' } : undefined}
      >
        {children}
      </div>
    </div>
  )
}

/** Dialog di tengah (tablet). Di HP gunakan Sheet sisi bawah. */
export function Dialog({
  open,
  onClose,
  label,
  children,
  lebar = 520,
  bawah,
  className,
}: {
  open: boolean
  onClose: () => void
  label: string
  children: ReactNode
  lebar?: number
  bawah?: boolean
  className?: string
}) {
  const ref = useFokus(open, onClose)
  if (!open) return null
  return (
    <div className={cx('absolute inset-0 z-50 flex justify-center overflow-clip', bawah ? 'items-end' : 'items-center p-6')}>
      <Latar onClose={onClose} label={label} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx(
          'relative flex max-h-full flex-col overflow-auto bg-white shadow-[0_8px_24px_rgba(0,0,0,.12)]',
          bawah ? 'w-full rounded-t-[20px] p-5 motion-safe:animate-masuk-bawah' : 'rounded-[20px] p-6',
          className,
        )}
        style={bawah ? undefined : { width: lebar, maxWidth: '100%' }}
      >
        {children}
      </div>
    </div>
  )
}
