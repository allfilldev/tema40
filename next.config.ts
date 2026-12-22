import type { NextConfig } from 'next'

/** Kompatibel output: 'export' (PRD 3.1). Set PENTOL_EXPORT=1 untuk ekspor statis ke out/. */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(process.env.PENTOL_EXPORT === '1' ? { output: 'export' as const } : {}),
  images: { unoptimized: true },
}

export default nextConfig
