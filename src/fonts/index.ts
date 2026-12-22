import localFont from 'next/font/local'

/** Golos Text 500 sampai 800, self-host (PRD 3.1). */
export const golos = localFont({
  src: [
    { path: './golos-text-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './golos-text-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './golos-text-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './golos-text-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-golos',
  adjustFontFallback: 'Arial',
})
