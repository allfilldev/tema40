# PRD Pentol: aplikasi kasir warung bakso

22 Desember 2026 · Alan

Dokumen ini ditujukan untuk developer (manusia atau Claude Code) yang membangun Pentol. Isinya:

- apa yang dibangun;
- arsitektur Next.js;
- cara membaca canvas dan storyboard;
- model data dan aturan hitung;
- perilaku tiap layar;
- kriteria selesai.

Tampilan dijelaskan di canvas, sedangkan perilaku dijelaskan di dokumen ini.

## 1. Ringkasan

**Pentol** adalah tema aplikasi All Fill Dev berupa kasir (POS) web untuk warung bakso dan mi ayam, dilihat dari sisi kasir saja. Contoh warungnya **Bakso Lestari** (fiktif) dengan 1 kasir, 8 meja, dan jam ramai saat makan siang.

- **Perangkat utama:** tablet landscape 10 inci (desain 1280 × 800).
- **Perangkat kedua:** HP Android portrait (desain 390 × 844).
- **Desktop:** menampilkan tampilan tablet di tengah layar.
- **Tanpa backend:** tidak ada server, database, atau akun. Semua data disimpan di browser perangkat (IndexedDB), dengan cadangan berupa file JSON.
- **Pembayaran:** QRIS statis yang dikonfirmasi manual oleh kasir, tunai, atau campur keduanya.
- **Cetak:** memakai dialog cetak browser dengan lebar kertas 58 mm.
- **Pengecualian dari pola tema showcase:** tidak ada footer, tidak ada checkout WhatsApp, dan ShowcaseCTA hanya muncul di layar Login dan Info (lihat 4.17).

### Sumber yang harus dibaca

| Sumber | Isi | Lokasi |
| --- | --- | --- |
| PRD ini | Perilaku, arsitektur, data, kriteria selesai | `pentol/PRD-Pentol.md` |
| Storyboard | Adegan S1 sampai S20, aturan hitung, teks batas, token warna | `pentol/Storyboard-Pentol.md` (salinan Docs: https://claude.ai/artifact/NEPUhhQhFCxWUhHJkEb6Gd) |
| Canvas Pentol | Desain 20 layar, data contoh, interaksi mockup | https://claude.ai/artifact/8hp5TWBo2EWybEridu4wTy (slug `3e62bbca-50f6-4cb4-b2df-951f98d3e7ac`) |
| Riset referensi | Pola dari majoo, Kasir Pintar, Pawoon, Olsera | `pentol/Riset-Referensi-Pentol.md` |
| Prompt aset | Asal 24 foto menu | `pentol/Prompt-Generate-Gambar-Pentol.md` |
| Aset jadi | 24 foto menu webp 512 × 512 | `pentol-assets.zip` (folder `menu/`) |

### Urutan prioritas kalau ada yang bertentangan

1. PRD ini.
2. Canvas page **pentol**, untuk visual, tata letak, dan teks layar.
3. Storyboard bagian 1 (Keputusan Alan), 3 (Aturan layar kasir), 5 sampai 9.
4. Storyboard bagian 4 (Tata letak) dan 10 (Catatan teknis). Bagian ini **sudah digantikan sebagian oleh canvas**, lihat 2.5.
5. Canvas page **arsip** (Opsi 1 dan Opsi 2): hanya arsip, **jangan dibangun**.

## 2. Cara membaca canvas

### 2.1 Struktur

Canvas adalah artifact Design. Semua filenya ada di folder `project/`:

- `project/canvas.json` adalah indeks. Isinya `boards` (file, posisi, ukuran, `page`, `title`), `pages` (`pentol`, `arsip`), dan `notes` (judul baris serta catatan tempel). Baca file ini dulu.
- `project/<Nama>.dc.html` berisi satu layar (artboard).

Ada dua cara mengambil file:

- Lewat tool artifact Claude: `list_files` lalu `read_file` pada slug `3e62bbca-50f6-4cb4-b2df-951f98d3e7ac`.
- Buka link canvas, lalu tekan **Play** di sebuah artboard untuk mencoba alurnya. Canvas ini publik.

Catatan tempel oranye di canvas: "Ketuk menu untuk menambah, ketuk baris keranjang untuk detail dan Pisah 1 porsi. Navigasi atas, Bayar, Simpan ke meja, Kas, Tutup shift, dan Kunci berpindah antar artboard. PIN demo 1234."

### 2.2 Anatomi file `.dc.html`

```html
<x-dc>
  <helmet> ... font Golos Text, CSS dasar, kelas .tn (tabular-nums), .afd-logo (mask logo) ... </helmet>
  <div style="width:1280px;height:800px; ...">        ← satu layar; style inline = spesifikasi visual
    {{totalText}}                                        ← nilai dari renderVals()
    <sc-for list="{{groups}}" as="g"> ... </sc-for>      ← perulangan
    <sc-if value="{{t.habis}}"> ... </sc-if>             ← percabangan
    <a href="O3-Tablet-Bayar.dc.html">                   ← pindah layar = rute di build
    <img src="{{t.img}}"> / <img src="/_blob/<id>">      ← aset canvas, lihat bagian 12
  </div>
</x-dc>
<script type="text/x-dc" data-dc-script>
const MENU=[...]; const FOTO={...}; const IMG={...};     ← data contoh menu dan peta gambar
class Component extends DCLogic { renderVals(){ ... } }  ← simulasi perilaku
</script>
```

Aturan membaca:

- **Style inline adalah spesifikasi.** Ukuran dalam px berlaku untuk lebar 1280 (tablet) atau 390 (HP). Terjemahkan ke Tailwind memakai token di bagian 9. Jangan menyalin hex mentah ke komponen.
- **Data contoh ada di `<script>`.** `MENU` berisi 24 menu, `R1` berisi ronde 1 Meja 3, dan pilihan mi, kuah, serta chip catatan juga ada di sana. Pindahkan semua data ini ke `src/content/`, bukan ke komponen.
- **Handler di `renderVals()` hanya simulasi.** Contohnya `add`, `dec`, `pisah`, `setOpt`. Logika yang benar ada di bagian 4 sampai 6 dokumen ini.
- **`{{t.img}}` diisi fungsi `imgOf(m)`.** Fungsi ini mengambil `FOTO[m.id]`. Id di mockup pendek (`halus`, `mab`, `estehj`); di build pakai slug dari tabel bagian 12.
- **Ilustrasi SVG di peta `IMG`** (bakso, mi, tambah, esteh, jeruk, air) adalah sisa dari Opsi 2. Abaikan, karena semua menu sudah punya foto.
- **Layar berisi `<a href>` ke layar lain** menunjukkan alurnya. Rute build untuk tiap layar ada di 2.3.
- **Angka di header** ("Shift 1 · Rina · buka 10.02", "Jumat, 18 Desember 2026") adalah contoh. Di build, angka ini diambil dari data shift.

### 2.3 Peta canvas ke rute dan komponen

**Page pentol, tablet 1280 × 800**

| File canvas | Judul | Rute / UI | Adegan storyboard |
| --- | --- | --- | --- |
| `T-Login.dc.html` | Login PIN | `/` | S1 |
| `T-BukaShift.dc.html` | Buka shift | `/kasir/buka-shift` | S2 |
| `O3-Tablet-Pesanan.dc.html` | Pesanan | `/kasir` | S3, S4, S6, S7 |
| `T-Detail.dc.html` | Pilihan detail dan Pisah 1 porsi | Sheet kanan di `/kasir` | S5 |
| `T-PesananKosong.dc.html` | Keranjang kosong | Keadaan `/kasir` | S17 |
| `T-AturHabis.dc.html` | Atur menu habis | Mode di `/kasir` (`?atur=1`) | S13 |
| `T-ErrorPenuh.dc.html` | Error penyimpanan penuh | Pita global di layout `/kasir` | S18 |
| `T-Meja.dc.html` | Meja dan open bill | `/kasir/meja` | S6, S7 |
| `O3-Tablet-Bayar.dc.html` | Bayar (tunai, QRIS, campur) | `/kasir/bayar?tagihan=<id>` | S8, S9, S10 |
| `T-Struk.dc.html` | Struk dan tiket dapur | `/kasir/struk?trx=<id>` dan `/cetak` | S11 |
| `T-Kas.dc.html` | Kas keluar dan masuk | `/kasir/kas` | S20 |
| `T-Riwayat.dc.html` | Riwayat | `/kasir/riwayat` | S12 |
| `T-RiwayatBatal.dc.html` | Batalkan transaksi | Dialog di `/kasir/riwayat` | S12 |
| `T-Kosong.dc.html` | Riwayat kosong | Keadaan `/kasir/riwayat` | S17 |
| `T-TutupShift.dc.html` | Tutup shift dan selisih kas | `/kasir/tutup-shift` | S14 |
| `T-Laporan.dc.html` | Laporan | `/kasir/laporan` | S15 |
| `T-Info.dc.html` | Info, data, ShowcaseCTA | `/kasir/info` | S16, ShowcaseCTA |
| `T-ErrorBlokir.dc.html` | Error penyimpanan diblokir | Layar penuh sebelum `/` atau `/kasir` | S18 |

**Page pentol, HP 390 × 844**

| File canvas | Judul | Rute / UI |
| --- | --- | --- |
| `O3-HP-Pesanan.dc.html` | HP · Pesanan | `/kasir` di bawah 1024 px |
| `O3-HP-Bayar.dc.html` | HP · Bayar | `/kasir/bayar` di bawah 1024 px |

Layar HP lainnya belum dibuat mockup-nya (catatan canvas: "HP, layar lain menyusul setelah review"). Ikuti aturan di 8.2 dan pertanyaan terbuka nomor 2.

### 2.4 Logika mockup ke file kode

| Logika di canvas | File di build |
| --- | --- |
| `add`, `same` (gabung baris sama), `dec` + toast Urungkan, `pisah` | `lib/keranjang.ts` |
| `def(id)` pilihan bawaan per kategori, `optText` ringkasan pilihan | `lib/pilihan.ts` |
| Total, biaya bungkus, tombol uang yang menambah, Uang pas, kembalian, campur | `lib/hitung.ts` |
| Hitung laci per pecahan, seharusnya, selisih | `lib/shift.ts` |
| Penjualan per jam, terlaris, tunai vs QRIS | `lib/laporan.ts` |
| `nf`, `rp` format angka | `lib/rupiah.ts` |

### 2.5 Yang berubah dari storyboard (ikuti canvas)

| Storyboard | Build mengikuti canvas |
| --- | --- |
| 4.1 Rail kiri 80 px (Pesanan, Meja, Riwayat, Laporan, Info) | **Navigasi atas** 64 px: nama warung + info shift, tab Pesanan, Meja (badge), Riwayat, Laporan, Info. Di kanan ada tombol Kas, Atur habis, Tutup shift, dan Kunci |
| 4.1 Grid 5 kolom, ubin sekitar 150 × 100 | **4 kolom, satu kolom per kategori** (Bakso, Mi Ayam, Tambahan, Minuman). Ubin tinggi 80 px dengan foto 60 × 60 di kiri, nama, dan harga |
| 4.1 Panel kanan 380 px terang | **Panel keranjang gelap 400 px** (`tinta`) |
| 4.2 HP grid 2 kolom | **HP daftar 1 kolom**: foto 58 × 58, nama, harga. Bar bawah gelap berisi total, Simpan ke meja, dan Bayar |
| 3.3 Ubin menu minimal 96 px | **80 px** agar 24 menu muat tanpa gulir. Tetap di atas batas target sentuh 48 px |
| 10 Rute `/`, `/kasir`, `/cetak` saja | Rute per layar seperti di 2.3, supaya tombol Back browser dan muat ulang tetap bekerja |
| 10 "Ilustrasi menu diputuskan di mockup" | **Foto** di semua ubin, aset di bagian 12 |

Ada satu hal yang **dinaikkan dari canvas**: tombol header di mockup tingginya 44 px, sedangkan di build **48 px** (aturan storyboard 3.3).

## 3. Arsitektur

### 3.1 Stack

- **Kerangka:** Next.js 15.5 App Router, React 19, TypeScript ~5.9 (bukan 7), Tailwind 4 (token di `@theme` dalam `globals.css`), pnpm 10.
- **Semua layar Client Component.** Tidak ada route handler, server action, database, atau variabel lingkungan rahasia. Build harus tetap kompatibel dengan `output: 'export'`: jangan memakai `cookies()`, `headers()`, atau rute dinamis tanpa `generateStaticParams`. Semua parameter dikirim lewat query string.
- **Penyimpanan:** IndexedDB lewat **Dexie 4**, dan `dexie-react-hooks` (`useLiveQuery`) supaya layar ikut berubah saat data berubah.
- **State UI:** **Zustand**, untuk keranjang aktif, mode atur habis, sheet detail, toast, dan status kunci. Keranjang aktif disalin ke IndexedDB (kunci `draft`) agar tidak hilang saat tab dimuat ulang.
- **Validasi:** `zod`, untuk file cadangan saat dipulihkan dan untuk file konten saat dev.
- **Font:** Golos Text self-host di `src/fonts` lewat `next/font/local`, bobot 500, 700, 800. `font-variant-numeric: tabular-nums` berlaku di seluruh aplikasi.
- **Ikon:** SVG inline (garis 2 px), boleh `lucide-react`. Tidak boleh ada logo bank atau e-wallet.
- **QR contoh:** paket `qrcode` dipakai sekali lewat script dev untuk membuat `public/qris-contoh.svg` berisi teks CONTOH. Bukan QRIS sungguhan.
- **Grafik:** tanpa library. Batang dibuat dengan div dan CSS.
- **Tes:** `vitest` untuk `lib/` (bagian 6 wajib lolos).

### 3.2 Bentuk sistem

```
Browser tablet / HP
  ├─ Next.js App Router (client)
  │    ├─ /            Login PIN + pilihan data contoh + ShowcaseCTA
  │    ├─ /kasir/*     layar kasir (guard: shift terbuka + tidak terkunci)
  │    └─ /cetak       halaman cetak 58 mm (struk, tiket dapur, ringkasan shift)
  ├─ Zustand           keranjang aktif, UI sementara
  ├─ Dexie (IndexedDB "pentol")
  │    shift · tagihan · transaksi · kas · menuStatus · meta
  └─ File konten (src/content/*.ts)  menu, harga, warung, teks
Cadangan: unduh / unggah pentol-cadangan-YYYY-MM-DD.json
```

### 3.3 Struktur folder

```
src/
  app/
    layout.tsx                 # font, <html lang="id">, cek penyimpanan (S18 blokir)
    page.tsx                   # Login PIN (T-Login)
    kasir/
      layout.tsx               # NavAtas, guard shift dan kunci, pita error penuh, kunci otomatis
      page.tsx                 # Pesanan (+ sheet Detail, mode Atur habis, keadaan kosong)
      buka-shift/page.tsx
      meja/page.tsx
      bayar/page.tsx           # ?tagihan=<id>
      struk/page.tsx           # ?trx=<id>
      kas/page.tsx
      riwayat/page.tsx
      tutup-shift/page.tsx
      laporan/page.tsx
      info/page.tsx
    cetak/page.tsx             # ?jenis=struk|dapur|shift&id=<id>
  components/
    kasir/  NavAtas.tsx GridMenu.tsx UbinMenu.tsx PanelKeranjang.tsx PilihMeja.tsx
            SheetDetail.tsx Toast.tsx Keypad.tsx TombolUang.tsx BlokKembalian.tsx
            DialogBatal.tsx PitaPeringatan.tsx Kunci.tsx
    hp/     ListMenu.tsx BarKeranjang.tsx SheetKeranjang.tsx NavBawah.tsx
    ui/     Button.tsx Segmented.tsx Chip.tsx Stepper.tsx Sheet.tsx Dialog.tsx Badge.tsx
    Logo.tsx ShowcaseCTA.tsx
  content/
    warung.ts                  # nama, alamat, telp, meja, modal bawaan, PIN demo, biaya bungkus, pajak, batasMenuTanpaTab
    menu.ts                    # kategori, menu, pilihan, chip catatan
    teks.ts                    # tagline, teks batas, pesan penutup struk
    site.ts                    # kontak All Fill Dev, url, prefill WhatsApp
  lib/
    db.ts                      # skema Dexie dan migrasi
    keranjang.ts pilihan.ts hitung.ts shift.ts laporan.ts rupiah.ts
    nomor.ts                   # nomor transaksi harian #001, kas #K1
    cadangan.ts                # ekspor, impor (zod), CSV
    demo.ts                    # generator data contoh 14 hari (seed tetap)
    penyimpanan.ts             # persist(), deteksi blokir dan penuh
    cetak.ts                   # buka /cetak lalu window.print()
  store/ui.ts                  # Zustand
  fonts/
public/
  images/menu/*.webp           # 24 foto (bagian 12)
  brand/allfilldev-logo.png
  qris-contoh.svg
scripts/
  buat-qris-contoh.ts
```

### 3.4 Guard dan alur rute

- `/` membaca `meta.sesi`. Bila belum pernah dibuka, tampilkan pilihan "Mulai dengan data contoh" atau "Mulai kosong" (S1).
- PIN benar akan menuju `/kasir/buka-shift` bila belum ada shift terbuka, atau ke `/kasir` bila sudah ada.
- `kasir/layout.tsx` mengarahkan ke `/` bila layar terkunci, dan ke `/kasir/buka-shift` bila belum ada shift terbuka. Pengecualiannya halaman `buka-shift`, `info`, dan `laporan`.
- Status kunci disimpan di `sessionStorage`. Tab baru selalu mulai dalam keadaan terkunci.

## 4. Fitur dan perilaku

Semua angka contoh mengikuti storyboard bagian 5 dan 7.

### 4.1 Login PIN (S1, `T-Login`)

- **Tata letak:** dua kolom.
  - **Kiri:** tanggal dan jam (berjalan), nama warung, deskripsi singkat, kartu "Pertama kali membuka?", dan kartu ShowcaseCTA gelap.
  - **Kanan:** "Masukkan PIN kasir", 4 titik, keypad 3 × 4 (tombol 72 px), lalu "PIN demo: 1234" dan teks batas PIN.
- **Kartu "Pertama kali membuka?"** hanya tampil bila `meta.sesi` belum ada.
  - "Mulai dengan data contoh" menjalankan `lib/demo.ts`.
  - "Mulai kosong" hanya membuat `meta.sesi`.
  - Setelah salah satunya dipilih, kartu ini hilang.
- **PIN:**
  - PIN diambil dari `warung.pin` (bawaan 1234) dan dibandingkan di client.
  - Salah 3 kali: keypad nonaktif 30 detik dengan hitung mundur.
  - PIN bukan pengaman, jadi jangan menulis di dokumentasi bahwa PIN mengamankan data.

### 4.2 Buka shift (S2, `T-BukaShift`)

- **Tata letak:** kartu di tengah layar.
- **Isi kartu, dari atas ke bawah:**
  - tanggal dan nomor shift;
  - tagline acak dari `teks.taglineBuka`;
  - segmen kasir (daftar dari `warung.kasir`);
  - modal kas awal (bawaan `warung.modalBawaan` = 200.000) dengan tombol 100.000, 200.000, 300.000, dan Nominal lain (keypad);
  - tombol "Buka shift".
- **Menu yang masih habis:** bila ada menu dengan status habis, tampilkan pita kuning "N menu masih ditandai habis dari kemarin: <nama>." dengan tombol "Aktifkan lagi". Setelah ditekan, teks berganti "✓ Semua menu aktif lagi."
- **Nomor shift:** dihitung per tanggal, mulai dari 1.
- **Saat shift pertama dibuka:** panggil `navigator.storage.persist()` (lihat 4.15).
- **Meja yang terbawa:** meja belum bayar dari shift sebelumnya tetap terbuka dan langsung tampil di Meja.

### 4.3 Pesanan tablet (S3, S4, `O3-Tablet-Pesanan`)

**Nav atas (64 px, putih)**
- Kiri: nama warung, lalu "Shift N · <kasir> · buka HH.MM".
- Tengah: tab Pesanan, Meja (badge kuning berisi jumlah tagihan belum bayar), Riwayat, Laporan, Info.
- Kanan: Kas, Atur habis, Tutup shift, dan Kunci (ikon gembok).
- Tab aktif memakai latar `marun-tint` dan teks `marun`.

**Grid menu (kiri)**
- 4 kolom, satu kolom per kategori, dengan judul kategori kecil di atasnya.
- **Ubin:** tinggi 80, radius 14. Isinya foto 60 × 60 (radius 12, `object-fit: cover`), nama 16/700, dan harga 15/600 `teks-sekunder` tanpa "Rp".
- **Ubin terpilih:** garis 2 px `marun` dan badge jumlah bulat `marun` di pojok foto.
- **Menu habis** tetap di posisinya:
  - latar `permukaan`, garis putus 1,5 px #CFCED4;
  - foto abu-abu (grayscale, opacity 0,3) dan nama `habis-nama`;
  - label HABIS.
  - Ketukan tidak menambah, tetapi memunculkan toast "<nama> habis hari ini".
- **Bila jumlah menu > `warung.batasMenuTanpaTab` (bawaan 28):** grid berubah menjadi tab kategori, seperti chip di HP, dengan isi grid 4 kolom.
- **Ketuk ubin:**
  - Menambah 1 porsi dengan pilihan bawaan (`lib/pilihan.ts`).
  - Bila ada baris dengan menu dan pilihan yang sama, qty baris itu bertambah.
  - Umpan balik: ubin berkedip 120 ms dan badge jumlah bertambah.
- **Tahan ubin 500 ms:** jalan pintas tersembunyi untuk membuka sheet detail baris menu tersebut. Bila menu belum ada di keranjang, satu porsi ditambahkan dulu.

**Panel keranjang (kanan, gelap, 400 px)**
- **Segmen** "Makan di sini" / "Bungkus".
- **Pilih meja** (hanya Makan di sini): grid 4 × 2 berisi meja 1 sampai 8, tombol 48 px.
  - Meja yang punya tagihan belum bayar diberi latar kuning `belum-tint` dengan teks gelap.
  - Meja terpilih memakai latar putih dengan teks `tinta`.
- **Judul**, misalnya "Meja 3", "Bungkus", atau "A.n. Bu Sari".
- **Bila meja sudah punya ronde:** ronde lama tampil abu dan terkunci ("Ronde 1 · tersimpan 11.48" + subtotal). Di atasnya "Ronde 2 · baru" berisi baris keranjang aktif.
- **Baris keranjang:** "4x Bakso Urat", ringkasan pilihan ("mi campur, kuah campur"), dan jumlah. Ketuk baris untuk membuka Sheet Detail.
- **Biaya bungkus** (hanya Bungkus): "Biaya bungkus N porsi" dengan nominal.
- **Kaki panel:** "Total · N item" dan total 40/800.
  - Tombol garis putih "Simpan ke meja".
  - Tombol isi `marun` "Bayar".
  - Bila mode Bungkus, "Simpan ke meja" diganti "Simpan atas nama" (lihat 4.6).
- **Keranjang kosong** (`T-PesananKosong`): "Kuah sudah panas." lalu "Ketuk menu untuk mulai. Ketuk baris pesanan untuk pilihan." Bayar dan Simpan nonaktif.
- **Toast** di bawah grid, contohnya "Bakso Urat dihapus · Urungkan". Tampil 4 detik, Urungkan mengembalikan baris ke posisi semula.

### 4.4 Sheet detail dan Pisah 1 porsi (S5, `T-Detail`)

- **Sheet dari kanan, lebar 316 px**, menimpa panel keranjang. Latar grid meredup.
- **Judul:** "Bakso Urat · 4 porsi" dengan tombol tutup ×.
- **Tombol "Pisah 1 porsi"** (garis, lebar penuh). Hanya aktif bila qty ≥ 2.
  - Qty baris dikurangi 1, lalu baris baru qty 1 dengan pilihan dan catatan yang sama disisipkan tepat di bawahnya.
  - Sheet langsung berpindah ke baris baru.
- **Grup pilihan:**
  - Mi (Bakso saja): Kuning, Bihun, Campur, Tanpa mi.
  - Kuah (Bakso dan Mi Ayam): Campur, Pisah. Bawaan Bakso Campur, Mi Ayam Pisah.
  - Segmen terpilih memakai `marun-tint` dengan garis `marun`.
- **Catatan cepat** (chip, boleh lebih dari satu): Tanpa seledri, Tanpa bawang goreng, Sambal pisah, Tanpa sawi, Kuah banyak, Tidak pedas.
  - Tambahan dari storyboard: kolom "Catatan lain" (opsional, maksimal 60 karakter). Kolom ini belum ada di mockup; letakkan di bawah chip.
- **Jumlah porsi:** stepper − angka +.
- **Kaki sheet:** "Hapus" (garis `batal` + ikon tong sampah, kiri) dan "Simpan" (isi `marun`, kanan).
  - Hapus menutup sheet dan memunculkan toast Urungkan.
- **Tambahan dan Minuman** tidak punya grup pilihan. Sheet hanya berisi catatan lain dan jumlah.
- **Aturan gabung:** setelah Simpan, baris dengan menu, pilihan, dan catatan yang sama digabung.

### 4.5 Atur menu habis (S13, `T-AturHabis`)

- Tombol "Atur habis" di nav atas berganti menjadi "Selesai atur" (isi `tinta`).
- Pita di atas grid: "**Ketuk menu yang habis hari ini.** Ketuk lagi untuk mengaktifkan. Status habis diatur manual, aplikasi ini tidak menghitung stok." Pita ini berisi tombol "Selesai".
- **Saat mode atur:**
  - Semua ubin bergaris putus.
  - Ketuk ubin untuk membalik status habis. Ubin tidak menambah ke keranjang.
- **Penyimpanan:** status disimpan di tabel `menuStatus` (`{ menuId, habis: true, sejak }`). Status tidak hilang otomatis; pengingat muncul di Buka shift (4.2).

### 4.6 Simpan ke meja, open bill, dan Meja (S6, S7, `T-Meja`)

**Simpan ke meja**
- Isi keranjang disimpan sebagai **ronde baru** di tagihan meja itu. Bila meja belum punya tagihan, tagihan baru dibuat.
- Toast: "Meja 3 disimpan · Rp138.000".
- Bila `pengaturan.cetakTiketDapur` nyala, tiket dapur ronde itu dicetak (4.10).
- Setelah itu keranjang kosong.

**Atas nama (tanpa meja)**
- Di mode Bungkus, tombol menjadi "Simpan atas nama". Tombol membuka input nama pendek (maksimal 20 karakter).
- Tagihan berjenis `atasNama`. Biaya bungkus tetap dihitung per ronde.

**Layar Meja**
- **Kiri:**
  - Judul "Meja" dengan ringkasan "3 meja dan 1 atas nama belum bayar · total Rp283.000".
  - Grid 4 × 2 ubin meja. Isi ubin terisi: badge "Belum bayar", total, "N ronde · M mnt". Ubin kosong berisi "Kosong".
  - Baris "Atas nama (tanpa meja)" dengan ubin tiap tagihan dan ubin garis putus "+ Pesanan atas nama".
- **Kanan** (panel gelap, tagihan terpilih):
  - judul, "N ronde · duduk M mnt", daftar item gabungan semua ronde, dan Total;
  - tombol "Pindah meja" (pilih meja kosong) dan "Cetak tagihan" (struk tanpa pembayaran, judul "TAGIHAN");
  - kaki: "Tambah pesanan" (ke `/kasir` dengan meja itu terpilih) dan "Bayar".
- **Meja kosong terpilih:** "Meja ini kosong." dengan tombol "Pesanan baru di meja ini".
- **Ronde lama** tidak bisa diedit. Yang bisa hanya **"Kurangi item"** dengan alasan wajib (chip Salah input, Pelanggan batal, Lainnya). Pengurangan dicatat di `ronde.koreksi[]`. Tombol ini ada di daftar item panel kanan (ikon − per item), belum ada di mockup, jadi gunakan gaya tombol garis kecil.
- **Batalkan tagihan yang belum dibayar:** tombol "Batalkan" (garis `batal`) di bagian bawah daftar item, dengan alasan yang sama seperti 4.9. Status tagihan menjadi `dibatalkan`.

### 4.7 Bayar (S8, S9, S10, `O3-Tablet-Bayar`)

**Masuk ke layar Bayar**
- Dari Pesanan: keranjang aktif disimpan dulu sebagai ronde (untuk Bungkus, tagihan sementara berjenis `bungkus`), lalu `/kasir/bayar?tagihan=<id>` dibuka.
- Dari Meja: langsung membuka tagihan meja.

**Kiri (panel gelap)**
- "Meja 3 · 15 item · 2 ronde · duduk 34 menit".
- **Harus dibayar** 64/800.
- **Diterima** dengan rincian di bawahnya ("50.000 + 10.000").
- **Blok Kembalian** 88/800:
  - Netral (abu) sebelum ada uang.
  - Berwarna `marun-terang` saat diterima ≥ total.
  - Bila kurang, tampil "Kurang RpX".

**Kanan**
- **Tab metode:** Tunai, QRIS, Campur (segmen besar).
- **Tunai:**
  - Tombol cepat: Uang pas, 10rb, 20rb, 50rb, 100rb.
  - Keypad "Nominal lain" (1 sampai 9, 000, 0, hapus) dengan tombol "Tambahkan nominal".
  - Tombol "Ulang".
- **Tombol uang selalu menambah.** Uang pas mengisi tepat sebesar total, menggantikan isi sebelumnya. Ulang mengosongkan.
- **Tombol selesai** di bawah:
  - Nonaktif "Uang belum cukup".
  - Aktif `marun` "Selesai · kembalian Rp8.000".
- **QRIS:**
  - Gambar `public/qris-contoh.svg` besar dengan teks "QRIS · CONTOH" dan nominal di atasnya.
  - Teks batas: "Minta pelanggan scan, lalu cek notifikasi masuk di HP Anda. Aplikasi ini tidak bisa mengecek pembayaran QRIS."
  - Tombol besar **"Sudah masuk Rp50.000"** (nominal tertulis di tombol) dan "Belum masuk, kembali".
  - Tidak ada hitung mundur dan tidak ada cek otomatis.
- **Campur:**
  1. "1 · Bagian QRIS": isi lewat keypad. Sisa tunai dihitung otomatis.
  2. Layar QRIS dengan tombol "QRIS masuk" untuk nominal bagian itu.
  3. Bagian tunai seperti Tunai.

**Selesai**
- Transaksi tersimpan (4.8).
- Overlay hasil:
  - "Lunas · <metode>" dengan centang hijau;
  - Kembalian besar;
  - "Meja 3 · #014 · Total Rp151.000";
  - tombol [Cetak struk] dan [Transaksi baru].
- Kembali otomatis ke `/kasir` setelah 8 detik tanpa sentuhan.
- Bila `pengaturan.cetakOtomatis` nyala, dialog cetak langsung terbuka.

### 4.8 Transaksi tersimpan

Setiap pembayaran selesai menghasilkan satu `Transaksi`:

- **Nomor harian:** `#001`, `#002`, dan seterusnya. Mulai ulang setiap tanggal (WIB, `Asia/Jakarta`).
- **Snapshot** nama, harga, pilihan, dan catatan semua baris dari semua ronde.
- **Angka:** subtotal, biaya bungkus, pajak, total.
- **Pembayaran:** metode, tunai diterima, bagian tunai, bagian QRIS, kembalian, rincian uang.
- **Waktu dan pemilik:** `lunasPada`, `shiftId`, kasir.

Setelah itu tagihan menjadi `lunas` dan meja kosong lagi.

### 4.9 Riwayat dan Batalkan (S12, `T-Riwayat`, `T-RiwayatBatal`)

**Pita cadangan.** Bila `meta.terakhirCadang` lebih dari 7 hari atau belum pernah, tampilkan pita kuning di atas: "Belum dicadangkan N hari. Data hanya ada di browser tablet ini." dengan tombol [Cadangkan].

**Kiri**
- "Riwayat hari ini" dengan ringkasan "Shift 1 · 5 transaksi, 1 dibatalkan · penjualan Rp307.000".
- Filter chip: Semua, Tunai, QRIS, Campur, Dibatalkan, Kas.
- Daftar (terbaru di atas) dengan kolom: nomor, jam, keterangan (Meja 3, Bungkus, "Kas keluar · Es batu"), metode, nominal, status.
  - Status selalu berupa teks: "Lunas" hijau, "Dibatalkan" `batal` dengan nominal dicoret, "Kas" netral.
  - Kas keluar tampil dengan nominal minus.

**Kanan (panel gelap)**
- Detail transaksi terpilih: item, metode, dan total.
- Tombol "Batalkan" (garis, warna `batal-di-gelap` #F08A72) dan "Cetak ulang".

**Dialog Batalkan**
- "Batalkan #013?"
- "Transaksi tidak dihapus. Statusnya jadi Dibatalkan dan tidak dihitung sebagai penjualan."
- Alasan wajib: Salah input, Pelanggan batal, Tercatat dua kali, Lainnya. Lainnya wajib diisi teks.
- Untuk transaksi dengan bagian tunai: "Uang tunai dikembalikan ke pelanggan?" [Ya] [Tidak].
- Selama alasan belum dipilih, tampil "Pilih alasan dulu." dan tombol konfirmasi nonaktif.
- Tombol: [Tidak jadi] dan tombol garis `batal` "Batalkan Rp42.000".

**Hasil batal**
- Status transaksi menjadi `dibatalkan` dengan alasan dan waktu.
- Transaksi dikeluarkan dari penjualan dan dihitung di "dibatalkan".
- Bila uang dikembalikan, bagian tunainya mengurangi "seharusnya di laci".

**Kas**
- Kas juga bisa dibatalkan dengan alasan yang sama.

**Keadaan kosong** (`T-Kosong`)
- Foto Bakso Campur 140 × 140 dengan radius 24.
- "Belum ada transaksi di shift ini."
- Teks: "Transaksi yang sudah dibayar dan kas keluar masuk akan muncul di sini, terbaru di atas."
- Tombol [Ke layar pesanan].

### 4.10 Struk dan tiket dapur (S11, `T-Struk`)

- **Layar `/kasir/struk`:**
  - Kiri: pratinjau struk pelanggan dan tiket dapur, masing-masing di kertas putih 58 mm.
  - Kanan: status "Lunas · #014", tombol [Cetak struk] (isi `marun`) dan [Cetak tiket dapur] (garis), dua toggle pengaturan, teks batas cetak, dan [Transaksi baru].
- **Isi struk:**
  - BAKSO LESTARI, alamat, dan telepon dari `warung`.
  - Nomor dan meja atau bungkus, tanggal dan jam, kasir.
  - Item dengan pilihan singkat.
  - Subtotal, biaya bungkus, pajak (bila nyala), TOTAL.
  - Baris pembayaran (QRIS, Tunai, Kembalian).
  - Pesan penutup "Terima kasih. Sampai ketemu lagi."
- **Tiket dapur:**
  - "MEJA 3 · RONDE 2" atau "BUNGKUS · A.n. Budi", jam, kasir.
  - Item dalam huruf besar dengan pilihan dan catatan.
  - Tanpa harga. "Tanpa harga. Hanya ronde baru."
- **Mekanisme cetak:**
  - `lib/cetak.ts` membuka `/cetak?jenis=struk&id=<trx>` di iframe tersembunyi, lalu memanggil `contentWindow.print()`.
  - CSS cetak: `@page { size: 58mm auto; margin: 0 }`, lebar isi 48 mm, font Golos Text 9 sampai 11 pt, hitam saja.
- **Teks batas:** "Cetak memakai dialog cetak browser. Tidak terhubung langsung ke printer Bluetooth. Printer thermal Bluetooth biasanya butuh aplikasi layanan cetak di Android, hasilnya tergantung printer."
- **Tanpa printer**, pratinjau struk tetap bisa ditunjukkan ke pelanggan.

### 4.11 Kas keluar dan masuk (S20, `T-Kas`)

- **Kiri:** "Catat kas" dengan:
  - segmen [Kas keluar] [Kas masuk];
  - nominal 48/800;
  - chip Es batu, Gas, Plastik, Tambah receh (satu terpilih);
  - kolom "Keterangan lain" (placeholder "Beli sawi di pasar");
  - tombol `marun` "Simpan kas keluar Rp25.000".
- **Tengah:** keypad 3 × 4 dengan 000.
- **Kanan (gelap):**
  - "Kas di shift ini" dengan dua kotak (Masuk, Keluar);
  - daftar entri: jam, keterangan, label "Kas masuk" atau "Kas keluar" (teks), dan nominal bertanda;
  - catatan kaki: "Kas masuk dan keluar ikut dihitung saat tutup shift, tidak masuk penjualan."
- **Nomor entri:** `#K1`, `#K2` per hari.
- **Batal:** lewat Riwayat (4.9).

### 4.12 Tutup shift (S14, `T-TutupShift`)

- **Pita peringatan:** bila ada tagihan terbuka, tampil pita kuning "2 meja belum bayar (Rp96.000). Bisa dibayar dulu, atau dibawa ke shift berikutnya." dengan tombol [Lihat meja].
- **Kiri, "Hitung uang di laci":**
  - Segmen [Per pecahan] [Total langsung].
  - **Per pecahan:** baris 100rb, 50rb, 20rb, 10rb, 5rb, 2rb, 1rb, Koin. Tiap baris berisi stepper (− angka +) dan subtotal rata kanan. Koin diisi dengan nominal, bukan jumlah.
  - **Total langsung:** keypad.
  - Kotak besar "Dihitung Rp1.445.000".
  - Baris ringkasan 4 kotak: Penjualan, Tunai, QRIS, Transaksi · porsi.
- **Kanan (gelap):**
  - "Shift 1 · Rina · 10.02 sampai 21.04".
  - Modal awal, Penjualan tunai, Kas masuk (+), Kas keluar (−).
  - **Seharusnya di laci** dan Dihitung.
  - **Blok Selisih:**
    - Kuning untuk kurang ("Selisih · Kurang" dan −Rp5.000 besar).
    - Hijau untuk lebih.
    - Netral untuk "Pas".
  - "Catatan selisih (opsional)".
  - Tagline "Laci beres. Sampai besok."
  - Tombol [Cetak ringkasan] dan [Tutup shift] (`marun`).
- **Setelah Tutup shift:**
  - Shift tersimpan dengan semua angka.
  - Tagihan terbuka tetap terbuka dan ikut ke shift berikutnya.
  - Layar terkunci, lalu kembali ke `/`.

### 4.13 Laporan (S15, `T-Laporan`)

- **Kepala:** judul "Laporan", tab [Hari ini] [Kemarin] [7 hari] [Pilih tanggal] (input date asli), dan [Ekspor CSV].
- **4 kartu angka:**
  - Penjualan (dengan jumlah transaksi).
  - Rata-rata per transaksi.
  - Porsi ("bakso dan mi ayam").
  - Selisih kas (dengan keterangan shift).
- **Grafik "Penjualan per jam (ribu rupiah)":**
  - Batang jam 10 sampai 20, nilai di atas tiap batang.
  - Jam tertinggi memakai `marun`, sisanya #D9D8DD.
  - Teks kanan "Paling ramai 12.00 sampai 13.00".
- **Tunai vs QRIS:** satu batang dua warna (`tinta` dan abu) dengan angka dan persen di bawahnya. Bagian campur dipecah sesuai porsinya.
- **Menu terlaris:** 5 teratas dengan batang dan "N porsi".
- **Kaki halaman:**
  - Kiri: "Dibatalkan N transaksi (RpX) · Kas keluar RpY · Kas masuk RpZ".
  - Kanan: "Dihitung dari data di perangkat ini."
- **Ekspor CSV:**
  - Dua tombol di menu kecil, [Transaksi] dan [Item terjual].
  - Nama file `pentol-transaksi-YYYY-MM-DD.csv` dan `pentol-item-YYYY-MM-DD.csv`.
  - Format: pemisah `;`, desimal tanpa titik ribuan, UTF-8 dengan BOM agar Excel membaca huruf dengan benar.
- **Keadaan kosong:** "Belum ada data untuk tanggal ini. Laporan terisi setelah transaksi pertama."

### 4.14 Info dan data (S16, `T-Info`)

- **Kiri, kartu "Data":**
  - Kartu peringatan kuning: "**Data hanya tersimpan di browser perangkat ini.** Tidak ada sinkron ke perangkat lain dan tidak ada cadangan otomatis. Kalau data browser dihapus, transaksi ikut hilang."
  - **Cadangkan:**
    - Mengunduh `pentol-cadangan-YYYY-MM-DD.json`.
    - Di bawahnya tampil "Terakhir dicadangkan: 8 hari lalu · 412 transaksi" atau "Belum pernah".
  - **Pulihkan:**
    - [Pilih file] lalu validasi zod.
    - Tampilkan ringkasan isi (rentang tanggal, jumlah transaksi).
    - Konfirmasi "Ganti semua data di perangkat ini".
  - **Ekspor CSV:** [Transaksi] [Item terjual].
  - Baris kecil: "Penyimpanan permanen: diizinkan browser · terpakai sekitar 0,4 MB" (dari `navigator.storage.estimate()`).
- **Kiri, kartu "Pengaturan"** (toggle):
  - Buka dialog cetak otomatis setelah bayar (bawaan mati).
  - Cetak tiket dapur saat simpan ke meja (bawaan nyala).
  - Kunci layar otomatis setelah 10 menit (bawaan nyala).
- **Kanan:**
  - Kartu gelap ShowcaseCTA (4.17).
  - Kartu "Batas aplikasi ini" berisi 5 poin dari storyboard bagian 8.
  - Kartu "Reset data demo" dengan tombol garis `batal` [Reset]:
    - konfirmasi dua langkah: dialog, lalu ketik RESET;
    - kosongkan IndexedDB, hapus `meta.sesi`, lalu kembali ke `/`.

### 4.15 Penyimpanan dan error (S18, `T-ErrorPenuh`, `T-ErrorBlokir`)

**Cek saat aplikasi dibuka** (`lib/penyimpanan.ts`)
- Buka Dexie lalu tulis dan hapus kunci uji.
- Bila gagal (mode penyamaran, situs diblokir), tampilkan layar penuh **Diblokir**:
  - ikon peringatan;
  - "Browser ini tidak mengizinkan aplikasi menyimpan data.";
  - penjelasan dan 2 poin saran;
  - [Coba lagi] dan [Pakai tanpa simpan].
- **Mode tanpa simpan:**
  - Dexie memakai `fake-indexeddb` di memori (impor dinamis).
  - Pita merah tetap: "Mode tanpa simpan. Data hilang saat tab ditutup."

**Penuh**
- Setiap penulisan dibungkus `try`.
- Bila penulisan gagal karena `QuotaExceededError`:
  - Data yang gagal tetap disimpan di Zustand (`antrianSimpan`).
  - Tampilkan pita merah menetap di bawah nav: "**Penyimpanan browser penuh.** Transaksi terakhir belum tersimpan. Data masih ditahan di layar ini. Unduh cadangan dulu, lalu hapus data lama."
  - Tombol [Unduh cadangan sekarang] (isi `tinta`) dan [Hapus data lebih dari 90 hari] (garis `batal`).
  - Setelah salah satu dijalankan, aplikasi mencoba menyimpan ulang otomatis.

**Persist**
- `navigator.storage.persist()` diminta saat buka shift pertama.
- Bila ditolak, Info menampilkan "Browser bisa menghapus data saat ruang perangkat menipis. Rajin cadangkan."

### 4.16 Kunci layar (S19)

- Tombol gembok di nav atas mengunci layar dan kembali ke `/` (PIN) tanpa menutup shift.
- **Kunci otomatis** setelah 10 menit tanpa sentuhan, bila pengaturan nyala. Timer di-reset oleh `pointerdown` dan `keydown`.
- **Pengecualian:** kunci otomatis tidak berjalan saat layar Bayar sedang menunggu "Sudah masuk", dan saat overlay Lunas tampil.

### 4.17 ShowcaseCTA (pengecualian)

- **Bentuk:** kartu gelap **inline**, tidak melayang.
  - Di Login: "Tema Pentol oleh All Fill Dev. Mau aplikasi kasir seperti ini untuk warung Anda?" dengan tombol putih [Tanya via WhatsApp].
  - Di Info: "Tema Pentol dibuat oleh All Fill Dev." dengan deskripsi singkat dan tombol yang sama.
- **Logo:** All Fill Dev satu warna `marun-terang` di latar gelap (mask).
- **Tautan:** `https://wa.me/62895326422692?text=<prefill>`. Prefill diambil dari `site.ts`; teksnya mengikuti allfilldev.com (lihat pertanyaan terbuka 4).
- **Yang tidak dipakai:**
  - Tidak ada footer.
  - Tidak ada tombol WA melayang.
  - `ShowcaseCTA` tidak dirender di layout global.
- Tulis pengecualian ini di README bagian "Catatan build".

### 4.18 Data contoh 14 hari (`lib/demo.ts`)

**Pemicu:** opsi "Mulai dengan data contoh" di Login.

**Generator:**
- Memakai RNG ber-seed tetap (mulberry32, seed 18122026), sehingga hasilnya sama setiap kali dibuat.
- Mundur 14 hari dari hari ini.

**Isi tiap hari:**
- 1 shift kasir Rina, buka 10.00 sampai 10.10, tutup 20.30 sampai 21.10.
- 45 sampai 65 transaksi, dengan puncak jam 12 sampai 13 (bobot jam 10:4, 11:15, 12:30, 13:20, 14:7, 15 sampai 20 masing-masing 4 sampai 6).
- Rasio tunai 60%, QRIS 35%, campur 5%.
- Rasio bungkus 30%.
- 1 transaksi dibatalkan tiap 2 sampai 3 hari.
- Kas keluar Es batu (Rp20.000 sampai Rp30.000) setiap hari, Gas setiap 3 hari.
- Selisih kas acak antara −10.000 dan +5.000, dibulatkan per 1.000.

**Hari ini:**
- Shift 1 terbuka (modal 200.000, buka 10.02).
- Transaksi #010 sampai #014 seperti di Riwayat mockup.
- Kas K1 dan K2.
- Tagihan terbuka:
  - Meja 3: ronde 1 (2x Mi Ayam Bakso kuah pisah, 6x Es Teh) dan ronde 2 (4x Bakso Urat, 2x Tahu bakso, 1x Es Jeruk).
  - Meja 5: Rp44.000.
  - Meja 7: Rp52.000.
  - A.n. Bu Sari: Rp36.000.
- Bakso Beranak ditandai habis.

**Rentang menu terlaris:** Bakso Urat, Mi Ayam, Bakso Campur, Mi Ayam Bakso, Bakso Halus.

**Penanda:** `meta.terakhirCadang` diisi 8 hari lalu, supaya pita pengingat terlihat.

## 5. Status dan transisi

```
Shift:     terbuka ──Tutup shift──► ditutup

Tagihan:   terbuka ──Simpan ke meja (ronde N+1)──► terbuka
             ├─ Bayar selesai ─────────────────► lunas      (→ Transaksi)
             └─ Batalkan (alasan) ─────────────► dibatalkan

Transaksi: lunas ──Batalkan (alasan, uang kembali ya/tidak)──► dibatalkan
Kas:       aktif ──Batalkan (alasan)──► dibatalkan
Menu:      tersedia ⇄ habis   (mode Atur habis)
Layar:     terkunci ⇄ terbuka (PIN, tombol gembok, otomatis 10 menit)
```

- Satu meja maksimal punya satu tagihan terbuka.
- Bungkus yang langsung dibayar juga dibuat sebagai tagihan `bungkus` (satu ronde), lalu langsung lunas. Dengan begitu struk dan tiket dapur memakai jalur yang sama.
- Tagihan terbuka tidak terikat ke shift saat ditutup. Saat dibayar, transaksinya masuk ke shift yang sedang terbuka.

## 6. Aturan hitung (`lib/hitung.ts`, `lib/shift.ts`)

```ts
// semua bilangan bulat rupiah
subtotal       = Σ (harga × qty) semua baris semua ronde − Σ koreksi
porsi          = Σ qty baris yang menu.porsi === true
biayaBungkus   = mode === 'bungkus' ? porsiBungkus × warung.biayaBungkus : 0
pajak          = warung.pajak.nyala ? round100((subtotal + biayaBungkus) × persen / 100) : 0
total          = subtotal + biayaBungkus + pajak

// tunai
diterima       = Σ rincianUang            // tombol cepat dan "Tambahkan nominal" menambah
uangPas()      → rincianUang = [bagianTunai]
kembalian      = max(0, diterima − bagianTunai)
bisaSelesai    = diterima ≥ bagianTunai

// campur
bagianQris     = input kasir (1 ≤ bagianQris < total)
bagianTunai    = total − bagianQris        // tunai penuh: bagianTunai = total; QRIS penuh: 0

// tutup shift
seharusnya     = modalAwal
               + Σ bagianTunai transaksi lunas di shift
               − Σ bagianTunai transaksi dibatalkan dengan uangDikembalikan
               + Σ kas masuk aktif − Σ kas keluar aktif
dihitung       = Σ (pecahan × jumlah) + koin   atau   input total langsung
selisih        = dihitung − seharusnya       // < 0 "Kurang", > 0 "Lebih", 0 "Pas"
```

- `round100` membulatkan ke Rp100 terdekat. Pajak bawaan mati.
- Format angka: `Rp138.000` tanpa spasi, memakai `Intl.NumberFormat('id-ID')`. Minus ditulis `−Rp5.000` (tanda minus U+2212) dan selalu diberi teks "Kurang".

**Uji wajib (vitest):**

| Kasus | Input | Hasil |
| --- | --- | --- |
| Bungkus S3 | 2 × Bakso Campur 20.000, bungkus 1.000/porsi | subtotal 40.000, bungkus 2.000, total 42.000 |
| Tunai S8 | total 42.000, ketuk 50rb | diterima 50.000, kembalian 8.000 |
| Tombol menambah | ketuk 50rb lalu 10rb | rincian [50.000, 10.000], diterima 60.000 |
| Uang pas | total 42.000 setelah 50rb | rincian [42.000], kembalian 0 |
| Campur S10 | total 151.000, QRIS 100.000, tunai 50rb + 10rb | bagian tunai 51.000, kembalian 9.000 |
| Rombongan S6 | 4 × Bakso Urat 18.000 + 2 × Mi Ayam Bakso 18.000 + 6 × Es Teh 5.000 | 138.000, porsi 6 |
| Ronde 2 S7 | + 2 × Tahu bakso 3.000 + 1 × Es Jeruk 7.000 | total meja 151.000 |
| Tutup shift S14 | modal 200.000, tunai lunas 1.245.000, kas masuk 50.000, kas keluar 45.000, dihitung 1.445.000 | seharusnya 1.450.000, selisih −5.000 |
| Batal tunai dikembalikan | seperti di atas + batal tunai 20.000 dengan uang kembali | seharusnya 1.430.000 |
| Gabung baris | tambah Bakso Urat 2 kali dengan pilihan bawaan | 1 baris qty 2 |
| Pisah 1 porsi | baris qty 4 → pisah | qty 3 dan baris baru qty 1, pilihan sama, posisi tepat di bawahnya |
| Pajak nyala 10% | subtotal 42.000 | pajak 4.200, total 46.200 |

## 7. Data

### 7.1 File konten

```ts
// src/content/warung.ts
export const warung = {
  nama: 'Bakso Lestari',
  alamat: 'Jl. Contoh No. 12, Semarang',
  telp: '0895-3264-22692',
  meja: 8,
  kasir: ['Rina', 'Pemilik'],
  modalBawaan: 200_000,
  tombolModal: [100_000, 200_000, 300_000],
  tombolUang: [10_000, 20_000, 50_000, 100_000],
  pecahan: [100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000],
  pin: '1234',
  biayaBungkus: 1_000,              // per porsi, 0 = mati
  pajak: { nyala: false, persen: 10, label: 'PB1' },
  batasMenuTanpaTab: 28,
  kunciOtomatisMenit: 10,
  qris: '/qris-contoh.svg',          // ganti dengan QRIS statis warung sungguhan
  penutupStruk: 'Terima kasih. Sampai ketemu lagi.',
  chipKas: ['Es batu', 'Gas', 'Plastik', 'Tambah receh'],
  alasanBatal: ['Salah input', 'Pelanggan batal', 'Tercatat dua kali', 'Lainnya'],
} as const;

// src/content/menu.ts
export type Kategori = 'bakso' | 'mi' | 'tambahan' | 'minuman';
export interface Menu { slug: string; nama: string; harga: number; kategori: Kategori; porsi: boolean; gambar: string }
export const kategori = [
  { id: 'bakso', nama: 'Bakso', pilihan: { mi: ['Kuning','Bihun','Campur','Tanpa mi'], kuah: ['Campur','Pisah'] }, bawaan: { mi: 'Campur', kuah: 'Campur' } },
  { id: 'mi', nama: 'Mi Ayam', pilihan: { kuah: ['Campur','Pisah'] }, bawaan: { kuah: 'Pisah' } },
  { id: 'tambahan', nama: 'Tambahan' },
  { id: 'minuman', nama: 'Minuman' },
];
export const chipCatatan = ['Tanpa seledri','Tanpa bawang goreng','Sambal pisah','Tanpa sawi','Kuah banyak','Tidak pedas'];
export const menu: Menu[] = [ /* 24 baris, lihat 7.2 */ ];
```

### 7.2 Menu (seed dari canvas)

| Slug | Nama | Kategori | Harga | Porsi |
| --- | --- | --- | --- | --- |
| bakso-halus | Bakso Halus | bakso | 15.000 | ya |
| bakso-urat | Bakso Urat | bakso | 18.000 | ya |
| bakso-campur | Bakso Campur | bakso | 20.000 | ya |
| bakso-telur | Bakso Telur | bakso | 20.000 | ya |
| bakso-beranak | Bakso Beranak | bakso | 25.000 | ya |
| bakso-mercon | Bakso Mercon | bakso | 22.000 | ya |
| mi-ayam | Mi Ayam | mi | 13.000 | ya |
| mi-ayam-bakso | Mi Ayam Bakso | mi | 18.000 | ya |
| mi-ayam-pangsit | Mi Ayam Pangsit | mi | 16.000 | ya |
| mi-ayam-ceker | Mi Ayam Ceker | mi | 17.000 | ya |
| mi-ayam-komplit | Mi Ayam Komplit | mi | 22.000 | ya |
| tambah-bakso-halus | Bakso halus 1 butir | tambahan | 2.500 | tidak |
| tambah-bakso-urat | Bakso urat 1 butir | tambahan | 3.500 | tidak |
| tahu-bakso | Tahu bakso | tambahan | 3.000 | tidak |
| pangsit-goreng | Pangsit goreng | tambahan | 2.000 | tidak |
| ceker | Ceker | tambahan | 3.000 | tidak |
| telur-rebus | Telur rebus | tambahan | 4.000 | tidak |
| kerupuk | Kerupuk | tambahan | 2.000 | tidak |
| es-teh | Es Teh | minuman | 5.000 | tidak |
| teh-hangat | Teh Hangat | minuman | 4.000 | tidak |
| es-jeruk | Es Jeruk | minuman | 7.000 | tidak |
| jeruk-hangat | Jeruk Hangat | minuman | 6.000 | tidak |
| air-mineral | Air Mineral | minuman | 4.000 | tidak |
| es-teh-jumbo | Es Teh Jumbo | minuman | 7.000 | tidak |

`gambar` = `/images/menu/<slug>.webp`. Urutan tabel ini adalah urutan ubin. Posisi ubin hanya berubah bila file ini diubah.

### 7.3 Tipe dan skema IndexedDB (`lib/db.ts`)

```ts
type Mode = 'makan' | 'bungkus';
interface Baris { id: string; slug: string; nama: string; harga: number; qty: number;
                  mi?: string; kuah?: string; catatan: string[]; catatanLain?: string }
interface Ronde { no: number; dibuatPada: number; baris: Baris[];
                  koreksi: { barisId: string; qty: number; alasan: string; pada: number }[] }
interface Tagihan { id: string; jenis: 'meja' | 'atasNama' | 'bungkus'; meja?: number; atasNama?: string;
                    mode: Mode; ronde: Ronde[]; dibukaPada: number;
                    status: 'terbuka' | 'lunas' | 'dibatalkan'; batal?: Batal; transaksiId?: string }
interface Pembayaran { metode: 'tunai' | 'qris' | 'campur'; bagianTunai: number; bagianQris: number;
                       rincianUang: number[]; diterima: number; kembalian: number }
interface Transaksi { id: string; nomor: number; tanggal: string /* YYYY-MM-DD WIB */; shiftId: string; kasir: string;
                      tagihanId: string; label: string; baris: Baris[]; porsi: number;
                      subtotal: number; biayaBungkus: number; pajak: number; total: number;
                      bayar: Pembayaran; lunasPada: number; status: 'lunas' | 'dibatalkan'; batal?: Batal }
interface Batal { alasan: string; catatan?: string; uangDikembalikan?: boolean; pada: number }
interface Kas { id: string; nomor: number; tanggal: string; shiftId: string; jenis: 'masuk' | 'keluar';
                nominal: number; keterangan: string; pada: number; status: 'aktif' | 'dibatalkan'; batal?: Batal }
interface Shift { id: string; nomor: number; tanggal: string; kasir: string; modalAwal: number;
                  dibukaPada: number; ditutupPada?: number;
                  hitung?: { mode: 'pecahan' | 'total'; pecahan?: Record<string, number>; koin?: number; total: number };
                  seharusnya?: number; selisih?: number; catatanSelisih?: string }
interface MenuStatus { slug: string; habis: boolean; sejak: number }

db.version(1).stores({
  shift:      '&id, tanggal, dibukaPada',
  tagihan:    '&id, status, meja',
  transaksi:  '&id, tanggal, shiftId, status, lunasPada',
  kas:        '&id, tanggal, shiftId',
  menuStatus: '&slug',
  meta:       '&kunci',   // sesi, pengaturan, terakhirCadang, draft (keranjang aktif), versiData
});
```

Semua nama, harga, dan pilihan disimpan sebagai snapshot di `Baris`, supaya struk lama tidak berubah saat file konten diubah. Waktu disimpan sebagai epoch ms, dan tanggal dihitung di zona `Asia/Jakarta`.

### 7.4 File cadangan

```json
{ "aplikasi": "pentol", "versi": 1, "dibuat": "2026-12-22T13:00:00+07:00",
  "warung": "Bakso Lestari",
  "data": { "shift": [], "tagihan": [], "transaksi": [], "kas": [], "menuStatus": [], "meta": [] } }
```

Saat impor, validasi dengan zod. Bila `versi` lebih baru dari aplikasi, tolak impor dengan pesan yang jelas. Impor menimpa semua data dalam satu transaksi Dexie.

### 7.5 Kunci lain

| Kunci | Tempat | Isi |
| --- | --- | --- |
| `pentol-terkunci` | sessionStorage | Layar terkunci atau tidak |
| `pentol-gagal-pin` | sessionStorage | Jumlah salah dan waktu jeda |
| `meta.draft` | IndexedDB | Keranjang aktif (mode, meja, baris) |

## 8. Layout dan responsif

### 8.1 Tablet dan desktop (≥ 1024 px)

- **Bingkai aplikasi:** lebar 100% sampai maksimal 1280 px, dan tinggi 100dvh sampai maksimal 800 px.
- **Di atas 1280 × 800:** bingkai berada di tengah dengan latar `tinta` di sekelilingnya dan radius 16 (storyboard 4.3).
- **Antara 1024 dan 1280 px:** kolom menu menyusut, sedangkan panel kanan tetap 400 px.
- **Layar Pesanan tidak menggulir halaman.** Bila tinggi kurang dari 800, grid menu menggulir sendiri dan panel keranjang menggulir daftar barisnya.

### 8.2 HP (< 1024 px)

Mengikuti `O3-HP-Pesanan` dan `O3-HP-Bayar`.

**Pesanan**
- **Kepala:** nama warung, "Shift 1 · Rina · Meja 3", tombol Kas (ikon), dan tombol menu (ikon garis).
- **Chip kategori:** Bakso, Mi Ayam, Tambahan, Minuman. Chip aktif berisi `marun`.
- **Daftar 1 kolom:** baris 72 px dengan foto 58, nama 17/700, harga.
- **Bar bawah gelap:**
  - "Meja 3 · 15 item · lihat" dengan total 32/800 di kanan;
  - [Simpan ke meja] (garis putih) dan [Bayar] (`marun`).
  - Ketuk teks "lihat" untuk membuka **sheet keranjang** dari bawah. Isinya ronde lama, baris dengan stepper − qty +, dan Total.
- **Pilih meja:** lewat tombol menu di kepala (sheet daftar 8 meja + Bungkus + Atas nama).
- **Detail item:** sheet dari bawah dengan isi sama seperti 4.4.

**Bayar**
- **Atas gelap:** "Bayar · Meja 3", Harus dibayar 48/800, Diterima dan Ulang, serta blok Kembalian 64/800.
- **Bawah:**
  - tab metode;
  - tombol uang 3 × 2 (Uang pas, 10rb, 20rb, 50rb, 100rb, Nominal lain), dengan Nominal lain membuka keypad di sheet;
  - tombol selesai di dasar layar.

**Layar lain (belum ada mockup HP)**
- **Menu ikon garis** membuka sheet navigasi: Meja, Riwayat, Kas, Laporan, Info, Atur habis, Tutup shift, Kunci.
- **Aturan umum:**
  - satu kolom;
  - panel gelap kanan di tablet pindah ke atas sebagai blok ringkasan;
  - aksi utama menempel di bawah;
  - dialog menjadi sheet dari bawah.
- **Meja:** grid 2 kolom.
- **Struk:** pratinjau di atas, tombol cetak di bawah.

### 8.3 Umum

- Target sentuh minimal 48 px, tombol keypad 64 px (tablet) atau 56 px (HP), jarak antar ubin 8 px.
- Aksi utama selalu di kanan bawah (tablet) atau di bawah (HP).
- Hapus dan Batal tidak pernah bersebelahan dengan Bayar.
- Sheet dan dialog meredupkan latar `rgba(28,18,20,.6)`. Tutup dengan tombol ×, ketuk latar, atau Esc.

## 9. Token desain (`@theme` di globals.css)

Palet C Marun Sambal, sumbernya storyboard bagian 9.

| Token | Hex | Pakai untuk |
| --- | --- | --- |
| `--color-marun` | #8E1B2E | **Hanya aksi utama** (Bayar, Simpan, Selesai, Sudah masuk, Buka shift, Tutup shift), item terpilih, tab aktif, badge jumlah |
| `--color-marun-tekan` | #74141F | Tombol utama saat ditekan |
| `--color-marun-tint` | #FBEDEF | Tab aktif, segmen terpilih, Uang pas |
| `--color-marun-terang` | #F4A9B5 | Marun di panel gelap, logo di latar gelap |
| `--color-tinta` | #1C1214 | Teks utama, panel gelap, tombol isi gelap |
| `--color-teks-di-gelap` | #C9C2C5 | Teks sekunder di panel gelap |
| `--color-teks-isi` | #3D3639 | Teks isi |
| `--color-teks-sekunder` | #615A5D | Harga ubin, meta |
| `--color-permukaan` | #F4F4F6 | Latar aplikasi, latar foto |
| `--color-permukaan-2` | #FAFAFB | Kartu |
| `--color-garis` | #E4E3E7 | Pemisah |
| `--color-garis-input` | #85808A | Tepi tombol garis netral dan input |
| `--color-lunas` / `--color-lunas-tint` | #1E7A45 / #E7F5EC | Lunas, selisih lebih |
| `--color-batal` / `--color-batal-tint` | #C8341A / #FDEEEA | Batal, Hapus, error. **Selalu tombol garis + ikon + teks** |
| `--color-batal-di-gelap` | #F08A72 | Batal di panel gelap (7,49:1) |
| `--color-belum` / `--color-belum-tint` / `--color-belum-garis` | #7A4D00 / #FFF4D6 / #B7791F | Belum bayar, peringatan, selisih kurang, badge Meja |
| `--color-habis-nama` | #8A8590 | Nama menu habis |
| `--color-logo` / `--color-logo-light` | #8E1B2E / #F4A9B5 | Logo All Fill Dev |

- **Cadangan Kobalt (#213A9C):** tidak dipakai, karena marun sudah lolos di mockup.
- **Font:** Golos Text. Bobot 500 (teks), 700 (nama menu, tombol), 800 (total, kembalian). Semua angka `tabular-nums`.
- **Ukuran tablet:**
  - judul layar 22/800;
  - nama ubin 16/700, harga ubin 15/600;
  - total keranjang 40/800, total bayar 64/800, kembalian 88/800;
  - label 13/500.
- **Ukuran HP:** nama menu 17/700, total bar 32/800, total bayar 48/800, kembalian 64/800.
- **Radius:**
  - ubin 14 dan foto 12;
  - tombol 10 sampai 12;
  - kartu 16;
  - sheet 20 (sisi dalam);
  - chip dan badge 99.
- **Tanpa box-shadow** kecuali sheet (bayangan tipis 0 8 24 rgba(0,0,0,.12)). Tidak ada latar krem.
- **Status tidak pernah hanya warna:** selalu ada teks atau ikon (HABIS, Lunas, Dibatalkan, Belum bayar, Kurang, Lebih).
- **Tagline** (`teks.ts`):
  - buka shift: "Laci siap, kuah siap.", "Kompor nyala, kasir siap.", "Siap melayani jam makan siang.";
  - tutup shift: "Laci beres. Sampai besok.", "Hari ini selesai. Terima kasih sudah melayani.";
  - keranjang kosong: "Kuah sudah panas."

## 10. Motion

Tanpa library animasi. Semua gerak memakai CSS transition dengan `motion-safe:` dan dimatikan di `prefers-reduced-motion`.

| No | Gerak | Durasi |
| --- | --- | --- |
| M1 | Ubin berkedip saat ditambah, badge jumlah membesar sedikit | 120 ms |
| M2 | Sheet detail masuk dari kanan (tablet) atau bawah (HP) | 200 ms masuk, 160 ms keluar |
| M3 | Toast naik dari bawah, hilang setelah 4 detik | 160 ms |
| M4 | Angka total dan kembalian berganti (fade) | 120 ms |
| M5 | Overlay Lunas: centang membesar | 240 ms |
| M6 | Pita error muncul turun dari bawah nav | 160 ms |

Getaran pendek (`navigator.vibrate(10)`) saat menambah menu di HP, bila tersedia. Bisa dimatikan di Info.

## 11. Aksesibilitas, cetak, keamanan

- **Bahasa:** `<html lang="id">`.
- **Ubin menu:** `<button>` dengan `aria-label` "Bakso Urat, 18.000, 4 di keranjang". Ubin habis `aria-disabled` dengan label "... habis".
- **Komponen pilihan:**
  - Segmen memakai `role="radiogroup"`.
  - Chip catatan memakai checkbox.
  - Stepper diberi `aria-label` dan `aria-live`.
- **Pengumuman:** total, kembalian, dan toast memakai `aria-live="polite"`.
- **Sheet dan dialog:** `role="dialog"` dan `aria-modal`. Fokus masuk ke sheet dan kembali ke pemicu saat ditutup.
- **Kontras:** semua teks ≥ 4,5:1, kecuali nama menu habis (kontrol nonaktif).
- **Cetak:** halaman `/cetak` hanya hitam putih, tanpa gambar menu. Logo tidak dicetak; nama warung dicetak sebagai teks tebal.
- **Keamanan:**
  - Tidak ada data yang keluar dari perangkat.
  - Tidak ada analitik, cookie, atau font dari CDN.
  - PIN hanya kunci layar.
  - Impor cadangan divalidasi, dan teks dari file dirender sebagai teks, bukan HTML.
- **SEO:**
  - `/` boleh diindeks dengan judul "Pentol · Kasir warung bakso".
  - `/kasir/*` dan `/cetak` diberi `noindex`.
- **Offline:** setelah dibuka sekali, aplikasi boleh berjalan tanpa internet. Tambahkan service worker sederhana (precache halaman dan aset) bila waktunya cukup; ini opsional, lihat pertanyaan terbuka 5.

## 12. Peta aset

Semua foto ada di `pentol-assets.zip`, folder `menu/`, berukuran 512 × 512 webp. Taruh di `public/images/menu/`. Kolom blob adalah id `/_blob/<id>` di canvas (dipakai lewat `FOTO` di script artboard). File mentah dari Flow ada di `_assets/pentol/` milik Alan.

| File | Id di mockup | Blob di canvas | Dipakai di |
| --- | --- | --- | --- |
| menu/bakso-halus.webp | halus | 5433fefd29d51427f327f8ddd1255fa5 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/bakso-urat.webp | urat | ae108e257a2c56b422fddcd02d45637c | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/bakso-campur.webp | campur | 373c4e86616ee0ba8cc83e460043380a | Pesanan, Riwayat kosong |
| menu/bakso-telur.webp | telur | 01c4996548a92c6ecb362e096c19a878 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/bakso-beranak.webp | beranak | ad07c26038ac75c1a3ac99a305180b2d | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/bakso-mercon.webp | mercon | 61e761a026269fbf8fdc99f5f8385296 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/mi-ayam.webp | ma | d73de7c8fdd8bede3e935872fa07c90d | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/mi-ayam-bakso.webp | mab | eb7f6a3246557473099f1b143ae7b499 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/mi-ayam-pangsit.webp | map | 0c6853739a99dac711f48f177527a0a1 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/mi-ayam-ceker.webp | mac | 7fb91a1e31f14a0b178e45d80e00ba56 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/mi-ayam-komplit.webp | mak | 0cfb2b80fd87e9999051ebfed400e90f | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/tambah-bakso-halus.webp | bh | 71dc55553017a45f4007780b9efc02f4 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/tambah-bakso-urat.webp | bu | 69c1a852c77064cd97e46c1ddf5955bd | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/tahu-bakso.webp | tahu | ffbac6d0b3c9808f6f678e97b5b8ba73 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/pangsit-goreng.webp | pg | 090ebde90d0b7eccc9bd1cd0880ee734 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/ceker.webp | ceker | 5c57cb29a7a8c0cc9f13ed961422dc72 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/telur-rebus.webp | telurr | 597fa1563ca67f06911794b2bf8b0655 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/kerupuk.webp | krupuk | 26b2aa32ac12f2a1af2927b8e28fb330 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/es-teh.webp | esteh | 19ed3390dbbf888d723fb4b696f54d3c | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/teh-hangat.webp | teh | e4ee4d4d6ff3a1af0ae345d9e3e288a0 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/es-jeruk.webp | esjeruk | 161ff815b08197b5e8a39bcf0e4b1e6f | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/jeruk-hangat.webp | jeruk | b38c1f366abea1e1b4787fa13c7525e6 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/air-mineral.webp | air | 52f54cca2e3f993d30ad8af4aac42445 | Pesanan, Detail, Atur habis (tablet dan HP) |
| menu/es-teh-jumbo.webp | estehj | 6ff8ea8bce05c8f2835b96c48574686b | Pesanan, Detail, Atur habis (tablet dan HP) |
| brand/allfilldev-logo.png | (logo) | 7be78f335ed304ab8d200399bf7956c0 | Login, Info, dan semua mask logo |
| qris-contoh.svg | (dibuat kode) | tidak ada | Bayar QRIS |

Ukuran tampil: 60 × 60 (tablet) dan 58 × 58 (HP), `object-fit: cover`, radius 12. Pakai `next/image` dengan `unoptimized` (aman untuk ekspor statis), `sizes="64px"`, dan `priority` untuk 8 ubin pertama. Foto Bakso Campur juga dipakai di keadaan Riwayat kosong (140 × 140).

## 13. Deploy

Ikuti tahap 7 alur showcase (aaPanel, pm2, proxy nginx, SSL), dengan catatan berikut untuk Pentol:

1. Tidak ada database, `.env`, atau cron.
2. `pnpm install --frozen-lockfile && pnpm build`, lalu `pm2 start node_modules/next/dist/bin/next --name temaN-allfilldev -- start -p <port> -H 127.0.0.1`.
3. Pastikan header `Cache-Control` untuk `/images/menu/*` dan `/_next/static/*` panjang (1 tahun, immutable). Ini sudah bawaan Next.
4. Jangan restart atau menjalankan `pm2 update` untuk app lain.
5. Karena build kompatibel dengan ekspor statis, Pentol bisa juga dilayani langsung oleh nginx dari folder `out/` tanpa pm2. Ini cadangan saja; ikuti pola pm2 kecuali Alan memutuskan lain.

## 14. Kriteria selesai

1. `pnpm build` lolos, `pnpm test` (vitest) lolos semua uji di bagian 6, dan tidak ada error di console.
2. Alur penuh di tablet 1280 × 800:
   - login 1234;
   - buka shift;
   - bungkus 2 Bakso Campur, bayar tunai 50rb, kembalian 8.000;
   - Meja 3 rombongan, simpan, ronde 2, bayar campur QRIS 100.000 + tunai 60.000, kembalian 9.000;
   - riwayat dan batal;
   - kas keluar;
   - tutup shift dengan selisih yang benar.
3. Pisah 1 porsi menghasilkan baris terpisah tanpa mengetik ulang menu, dan baris yang sama tergabung otomatis.
4. Menu habis tetap di posisinya, tidak bisa ditambah, dan pengingatnya muncul di Buka shift berikutnya.
5. Semua 24 menu tampil di tablet tanpa menggulir halaman. Dengan 29 menu di konten, grid berubah menjadi tab.
6. Muat ulang tab di tengah pesanan tidak menghilangkan keranjang, tagihan, atau transaksi.
7. Cadangkan lalu Reset lalu Pulihkan mengembalikan semua data dengan jumlah transaksi yang sama.
8. Mode penyamaran menampilkan layar Diblokir, dan "Pakai tanpa simpan" berjalan dengan pita merah.
9. Simulasi `QuotaExceededError` (tes manual dengan flag dev) menampilkan pita Penuh tanpa kehilangan transaksi terakhir.
10. Struk dan tiket dapur tercetak lebar 58 mm di dialog cetak Chrome Android dan desktop.
11. Laporan dengan data contoh menunjukkan puncak jam 12, dan Ekspor CSV terbuka benar di Excel (huruf dan angka).
12. Tampilan HP 390 × 844 untuk Pesanan dan Bayar sama dengan canvas. Layar HP lainnya bisa dipakai satu tangan.
13. Semua teks batas di storyboard bagian 8 ada di tempatnya.
14. Tidak ada logo bank atau e-wallet. Tidak ada footer. ShowcaseCTA hanya ada di Login dan Info.
15. Lighthouse aksesibilitas ≥ 90 di `/` dan `/kasir`.

## 15. Pertanyaan terbuka

1. Nomor tema dan port (`temaN`, `30NN`).
2. Layar HP selain Pesanan dan Bayar: cukup mengikuti aturan 8.2, atau perlu mockup dulu sebelum dibangun.
3. Kasir lebih dari satu dan Pemilik: saat ini hanya nama di Buka shift, tanpa hak akses berbeda. Usul tetap begitu.
4. Teks prefill WhatsApp ShowcaseCTA: salin dari allfilldev.com (belum ada di dokumen mana pun).
5. Service worker untuk offline: ikut versi pertama atau menyusul.
6. "Catatan lain" di sheet detail dan tombol "Kurangi item" di Meja belum ada di mockup. Usul: dibangun dengan gaya komponen yang sudah ada.
