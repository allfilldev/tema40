'use client'
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { bacaMeta, simpanDraft } from '@/lib/aksi'
import { usePengaturan, useShiftTerbuka } from '@/lib/data'
import { kunciLayar, terkunci } from '@/lib/kunci'
import { warung } from '@/content/warung'
import type { Draft } from '@/lib/tipe'
import { useUi } from '@/store/ui'
import { NavAtas } from './NavAtas'
import { NavHp } from '../hp/NavHp'
import { PitaPenuh } from './PitaPeringatan'
import { Toast } from './Toast'

const TANPA_GUARD_SHIFT = ['/kasir/buka-shift', '/kasir/info', '/kasir/laporan']

/** Guard kunci dan shift, nav, pita penuh, kunci otomatis, sinkron draft (PRD 3.4, 4.15, 4.16). */
export function KasirShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const path = usePathname() ?? '/kasir'
  const shift = useShiftTerbuka()
  const [bolehMasuk, setBolehMasuk] = useState(false)

  // kunci layar
  useEffect(() => {
    if (terkunci()) router.replace('/')
    else setBolehMasuk(true)
  }, [router])

  // shift
  const bebasShift = TANPA_GUARD_SHIFT.includes(path)
  useEffect(() => {
    if (!bolehMasuk || shift === undefined) return
    if (shift === null && !bebasShift) router.replace('/kasir/buka-shift')
    if (shift && path === '/kasir/buka-shift') router.replace('/kasir')
  }, [bolehMasuk, shift, bebasShift, path, router])

  useDraft(bolehMasuk)
  useKunciOtomatis(bolehMasuk)

  if (!bolehMasuk || shift === undefined) return null
  if (shift === null && !bebasShift) return null

  const tanpaNav = path === '/kasir/buka-shift' || path === '/kasir/bayar'
  return (
    <>
      {!tanpaNav && (
        <>
          <div className="hidden lg:block">
            <Suspense>
              <NavAtas shift={shift} />
            </Suspense>
          </div>
          <div className="lg:hidden">
            <NavHp shift={shift} />
          </div>
        </>
      )}
      <PitaPenuh />
      <div className="relative flex min-h-0 flex-1 flex-col overflow-clip">
        {children}
        <Toast className={path === '/kasir' ? 'bottom-[170px] left-4 lg:bottom-5' : 'bottom-5 left-4'} />
      </div>
    </>
  )
}

function useDraft(aktif: boolean) {
  const muat = useUi((s) => s.muatDraft)
  const siap = useUi((s) => s.draftSiap)
  useEffect(() => {
    if (!aktif || siap) return
    bacaMeta<Draft>('draft').then((d) => muat(d ?? null))
  }, [aktif, siap, muat])
  useEffect(() => {
    if (!siap) return
    let t: ReturnType<typeof setTimeout> | undefined
    const unsub = useUi.subscribe((s, p) => {
      if (s.baris === p.baris && s.mode === p.mode && s.meja === p.meja) return
      clearTimeout(t)
      t = setTimeout(() => simpanDraft({ mode: s.mode, meja: s.meja, baris: s.baris }), 250)
    })
    return () => {
      clearTimeout(t)
      unsub()
    }
  }, [siap])
}

function useKunciOtomatis(aktif: boolean) {
  const router = useRouter()
  const { kunciOtomatis } = usePengaturan()
  const tahan = useUi((s) => s.tahanKunci)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    if (!aktif || !kunciOtomatis || tahan > 0) return
    const ms = warung.kunciOtomatisMenit * 60_000
    const reset = () => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        kunciLayar()
        router.replace('/')
      }, ms)
    }
    reset()
    window.addEventListener('pointerdown', reset)
    window.addEventListener('keydown', reset)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('pointerdown', reset)
      window.removeEventListener('keydown', reset)
    }
  }, [aktif, kunciOtomatis, tahan, router])
}
