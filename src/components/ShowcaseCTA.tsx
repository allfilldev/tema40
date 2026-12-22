import { studioWaUrl } from '@/content/site'
import { cx } from '@/lib/cx'
import { Logo } from './Logo'

/** Kartu gelap inline, hanya di Login dan Info (PRD 4.17). Tidak dirender di layout global. */
export function ShowcaseCTA({ varian, className }: { varian: 'login' | 'info'; className?: string }) {
  if (varian === 'login')
    return (
      <div className={cx('flex items-center gap-3.5 rounded-2xl bg-tinta px-4 py-3.5 text-white', className)}>
        <Logo className="h-[45px] w-16" />
        <p className="flex-1 text-sm leading-snug text-teks-di-gelap">
          <b className="text-white">Tema Pentol oleh All Fill Dev.</b> Mau aplikasi kasir seperti ini untuk warung Anda?
        </p>
        <a
          href={studioWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center rounded-xl bg-white px-4 text-[15px] font-extrabold whitespace-nowrap text-tinta"
        >
          Tanya via WhatsApp
        </a>
      </div>
    )
  return (
    <section className={cx('gelap flex flex-col gap-3 rounded-[18px] bg-tinta p-[18px] text-white', className)}>
      <Logo className="h-16 w-[92px]" />
      <h2 className="text-xl leading-tight font-extrabold">Tema Pentol dibuat oleh All Fill Dev.</h2>
      <p className="text-[15px] leading-normal text-teks-di-gelap">
        Aplikasi kasir web untuk warung, bisa disesuaikan dengan menu dan cara kerja warung Anda.
      </p>
      <a
        href={studioWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-13 items-center justify-center rounded-xl bg-white text-base font-extrabold text-tinta"
      >
        Tanya via WhatsApp
      </a>
    </section>
  )
}
