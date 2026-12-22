'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'

const MQ = '(max-width: 1023.98px)'

function subscribe(cb: () => void) {
  const m = window.matchMedia(MQ)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

/** true bila lebar < 1024 px (tampilan HP, PRD 8.2). */
export function useHp(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MQ).matches,
    () => false,
  )
}

/** Jam berjalan, diperbarui tiap `ms`. */
export function useSekarang(ms = 15_000): number {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const i = setInterval(() => setT(Date.now()), ms)
    return () => clearInterval(i)
  }, [ms])
  return t
}

export function getar() {
  try {
    navigator.vibrate?.(10)
  } catch {}
}
