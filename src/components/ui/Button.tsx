'use client'
import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cx } from '@/lib/cx'

export type Varian =
  | 'utama' // isi marun: hanya aksi utama
  | 'garis' // garis netral
  | 'garisTinta' // garis tinta tebal
  | 'garisMarun'
  | 'gelap' // isi tinta
  | 'batal' // garis merah + ikon + teks
  | 'garisPutih' // di panel gelap
  | 'putih' // isi putih di panel gelap
  | 'hantu'

const VARIAN: Record<Varian, string> = {
  utama: 'bg-marun text-white active:bg-marun-tekan disabled:bg-[#D9D8DD] disabled:text-teks-sekunder',
  garis: 'border-[1.5px] border-garis-input bg-white text-tinta active:bg-permukaan disabled:text-habis-nama disabled:border-garis',
  garisTinta: 'border-[1.5px] border-tinta bg-white text-tinta active:bg-permukaan disabled:opacity-50',
  garisMarun: 'border-[1.5px] border-marun bg-white text-marun active:bg-marun-tint disabled:opacity-50',
  gelap: 'bg-tinta text-white active:bg-tinta-3 disabled:opacity-50',
  batal: 'border-[1.5px] border-batal bg-white text-batal active:bg-batal-tint disabled:opacity-50',
  garisPutih: 'border-[1.5px] border-white bg-transparent text-white active:bg-tinta-3 disabled:opacity-40',
  putih: 'bg-white text-tinta active:bg-permukaan disabled:opacity-50',
  hantu: 'bg-transparent text-tinta active:bg-permukaan',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  varian?: Varian
  ukuran?: 'sm' | 'md' | 'lg' | 'xl'
}

const UKURAN = {
  sm: 'h-12 px-3.5 text-sm rounded-xl',
  md: 'h-13 px-4 text-[15px] rounded-xl',
  lg: 'h-14 px-5 text-base rounded-xl',
  xl: 'h-16 px-6 text-[19px] rounded-[14px] font-extrabold',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { varian = 'garis', ukuran = 'md', className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 font-bold transition-colors motion-reduce:transition-none',
        UKURAN[ukuran],
        VARIAN[varian],
        className,
      )}
      {...rest}
    />
  )
})
