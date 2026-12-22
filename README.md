# Pentol

A showcase All Fill Dev theme: a web POS for a bakso and mi ayam stall (sample stall: Bakso Lestari, fictional). Specification in `docs/PRD.md`, visual reference in `docs/canvas/project/` (a copy of the Pentol canvas).

There is no backend. All data is stored in the browser's IndexedDB (Dexie). Backups are JSON files.

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm test           # calculation rules for PRD section 6, sample data, backup, CSV
pnpm build
pnpm qris           # recreate public/qris-contoh.svg (EXAMPLE text, not a real QRIS)
```

- Demo PIN `1234` (content in `src/content/warung.ts`). The PIN only locks the screen.
- First time: choose "Mulai dengan data contoh" (14 days of history, fixed seed) or "Mulai kosong".
- Reset: Info, Reset data demo (two steps, type RESET).

## Where to change things

| Need | File |
| --- | --- |
| Stall name, address, tables, opening float, cashiers, takeaway fee, tax, QRIS | `src/content/warung.ts` |
| Menu, prices, categories, options, note chips | `src/content/menu.ts` (array order = tile order) |
| Taglines, limitation text | `src/content/teks.ts` |
| All Fill Dev contact, WhatsApp prefill | `src/content/site.ts` |
| Design tokens | `@theme` in `src/app/globals.css` |
| Calculation rules | `src/lib/hitung.ts`, `src/lib/shift.ts`, `src/lib/laporan.ts` |

## Dev flags

- `?simulasiPenuh=1` on any page: every write fails with `QuotaExceededError` until "Unduh cadangan sekarang" or "Hapus data lebih dari 90 hari" is pressed (or `?simulasiPenuh=0`). Used to test the Full banner (PRD 4.15).
- `PENTOL_EXPORT=1 pnpm build`: static build to `out/` (`output: 'export'`), the fallback when serving straight from nginx.

## Build notes

- **ShowcaseCTA exception:** this theme has no footer, no floating WhatsApp button, and no WhatsApp checkout. `ShowcaseCTA` is not rendered in the global layout; it appears only as an inline dark card on Login (`/`) and Info (`/kasir/info`). The reason: this is a cashier app the cashier uses all day, so marketing elements must not get in the way at the point of sale.
- All screens are Client Components. There are no route handlers, server actions, or environment variables. Parameters go through the query string (`?tagihan=`, `?trx=`, `?atur=1`).
- Printing goes through `/cetak` in a hidden iframe plus `window.print()`, 58 mm paper. Kitchen tickets print automatically on "Simpan ke meja" when the setting is on.
- The detail sheet uses the canvas width (440 px, overlaying the cart panel). PRD 4.4 says 316 px, but at that width the content of the cart panel underneath would still show.
- Placeholders that still need deciding: theme number and port (`temaN`, `30NN`), and the WhatsApp prefill in `site.ts` (taken from the canvas text for now).
- The offline service worker is not in this version yet (PRD open question 5).

## Deploy

Follow stage 7 of the showcase flow (aaPanel, pm2, nginx, SSL). There is no `.env`, database, or cron.

```bash
pnpm install --frozen-lockfile && pnpm build
pm2 start node_modules/next/dist/bin/next --name temaN-allfilldev -- start -p <port> -H 127.0.0.1
```
