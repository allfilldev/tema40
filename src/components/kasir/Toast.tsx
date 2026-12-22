'use client'
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useUi } from '@/store/ui'
import { cx } from '@/lib/cx'

/** Toast dengan Urungkan, hilang setelah 4 detik (PRD 4.3, M3). */
export function Toast({ className }: { className?: string }) {
  const toast = useUi((s) => s.toast)
  const tutup = useUi((s) => s.tutupToast)
  useEffect(() => {
    if (!toast) return
    const i = setTimeout(tutup, 4000)
    return () => clearTimeout(i)
  }, [toast, tutup])
  return (
    <div aria-live="polite" className={cx('pointer-events-none absolute z-30', className)}>
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-center gap-3 rounded-xl bg-tinta py-1.5 pr-1.5 pl-4 text-[15px] font-semibold text-white motion-safe:animate-naik"
        >
          <span>{toast.teks}</span>
          {toast.urungkan && (
            <button
              type="button"
              onClick={() => {
                toast.urungkan?.()
                tutup()
              }}
              className="h-11 rounded-[10px] border-[1.5px] border-marun-terang px-3.5 font-bold text-marun-terang"
            >
              Urungkan
            </button>
          )}
          <button type="button" aria-label="Tutup pesan" onClick={tutup} className="flex size-11 items-center justify-center rounded-[10px]">
            <X aria-hidden size={18} strokeWidth={2} />
          </button>
        </div>
      )}
    </div>
  )
}
