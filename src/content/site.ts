/**
 * Kontak All Fill Dev untuk ShowcaseCTA (PRD 4.17). Hanya dipakai di Login dan Info.
 * Placeholder: nomor tema dan URL diganti saat deploy (PRD 15.1, 15.4).
 */
export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://temaN.allfilldev.com',
  contact: {
    whatsapp: '62895326422692',
  },
  studio: {
    name: 'All Fill Dev',
    message: 'Halo All Fill Dev, saya tertarik dengan tema Pentol (aplikasi kasir).',
  },
} as const

export const studioWaUrl = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(site.studio.message)}`
