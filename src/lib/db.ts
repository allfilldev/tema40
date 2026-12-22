/** Skema Dexie (PRD 7.3). Instance bisa diganti ke fake-indexeddb untuk mode tanpa simpan. */
import Dexie, { type EntityTable } from 'dexie'
import type { Kas, MenuStatus, Meta, Shift, Tagihan, Transaksi } from './tipe'

export type PentolDB = Dexie & {
  shift: EntityTable<Shift, 'id'>
  tagihan: EntityTable<Tagihan, 'id'>
  transaksi: EntityTable<Transaksi, 'id'>
  kas: EntityTable<Kas, 'id'>
  menuStatus: EntityTable<MenuStatus, 'slug'>
  meta: EntityTable<Meta, 'kunci'>
}

export const NAMA_DB = 'pentol'
export const VERSI_DATA = 1

export function buatDb(opsi?: ConstructorParameters<typeof Dexie>[1]): PentolDB {
  const d = new Dexie(NAMA_DB, opsi) as PentolDB
  d.version(1).stores({
    shift: '&id, tanggal, dibukaPada',
    tagihan: '&id, status, meja',
    transaksi: '&id, tanggal, shiftId, status, lunasPada',
    kas: '&id, tanggal, shiftId',
    menuStatus: '&slug',
    meta: '&kunci',
  })
  return d
}

let instance: PentolDB | null = null

export function db(): PentolDB {
  if (!instance) instance = buatDb()
  return instance
}

export function gantiDb(d: PentolDB) {
  instance?.close()
  instance = d
}

export const TABEL = ['shift', 'tagihan', 'transaksi', 'kas', 'menuStatus', 'meta'] as const
export type NamaTabel = (typeof TABEL)[number]
