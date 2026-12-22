import type { Metadata } from 'next'

export const metadata: Metadata = { robots: { index: false, follow: false }, title: 'Cetak · Pentol' }

export default function CetakLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{`
        html, body { background: #fff !important; }
        @page { size: 58mm auto; margin: 0; }
        @media print {
          .cetak-sembunyi { display: none !important; }
          .kertas { width: 48mm !important; padding: 2mm 0 !important; margin: 0 auto; font-size: 9pt !important; color: #000 !important; border-radius: 0 !important; }
          .kertas * { color: #000 !important; opacity: 1 !important; border-color: #000 !important; }
          .kertas .text-\\[22px\\] { font-size: 13pt !important; }
          .kertas .text-lg { font-size: 11pt !important; }
          .kertas .text-xs, .kertas .text-\\[11px\\] { font-size: 8pt !important; }
        }
      `}</style>
      {children}
    </>
  )
}
