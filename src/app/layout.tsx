import type { Metadata, Viewport } from 'next'
import { Gerbang } from '@/components/Gerbang'
import { teks } from '@/content/teks'
import { golos } from '@/fonts'
import './globals.css'

export const metadata: Metadata = {
  title: teks.judulSitus,
  description: 'Aplikasi kasir web untuk warung bakso dan mi ayam. Tema Pentol oleh All Fill Dev.',
  icons: { icon: '/favicon.svg' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1C1214',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={golos.variable}>
      <body>
        <Gerbang>{children}</Gerbang>
      </body>
    </html>
  )
}
