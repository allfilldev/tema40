/** Cetak lewat iframe tersembunyi ke /cetak lalu window.print() (PRD 4.10). */
'use client'

export type JenisCetak = 'struk' | 'dapur' | 'tagihan' | 'shift'

export function urlCetak(jenis: JenisCetak, id: string, ronde?: number, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ jenis, id, ...extra })
  if (ronde !== undefined) q.set('ronde', String(ronde))
  return `/cetak?${q}`
}

let iframe: HTMLIFrameElement | null = null

export function cetak(jenis: JenisCetak, id: string, ronde?: number, extra?: Record<string, string>) {
  if (typeof document === 'undefined') return
  iframe?.remove()
  const f = document.createElement('iframe')
  f.setAttribute('aria-hidden', 'true')
  f.tabIndex = -1
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  f.src = urlCetak(jenis, id, ronde, extra)
  document.body.appendChild(f)
  iframe = f
  // halaman /cetak memberi tanda siap setelah data termuat
  const onPesan = (e: MessageEvent) => {
    if (e.source !== f.contentWindow || e.data !== 'pentol-cetak-siap') return
    window.removeEventListener('message', onPesan)
    try {
      f.contentWindow?.focus()
      f.contentWindow?.print()
    } catch {
      window.open(urlCetak(jenis, id, ronde, extra), '_blank')
    }
  }
  window.addEventListener('message', onPesan)
}
