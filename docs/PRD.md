# mockme: PRD dan dokumen teknis (selaras dengan FE)

Revisi 20 Des 2026. Dokumen ini menggantikan versi sebelumnya dan mengikuti frontend di `mock-frontend` (Next.js, 17 rute). Kalau kode FE dan dokumen ini berbeda, bagian "Keputusan yang masih terbuka" di akhir menjelaskan sisi mana yang harus berubah.

## Ringkasan

mockme mencetak struk harga untuk call token di X. Pengguna membayar per struk dengan ZEC shielded tanpa akun. Hash struk lalu dinotariskan di buku hash-chain Zcash yang bisa diaudit siapa saja.

| Hal | Isi |
| --- | --- |
| Kompetisi | Zcash Build Weekend, Category I Payments + Overpay Challenge |
| Batas submit | Senin 21 Des 2026, 01.59 WIB |
| Jaringan demo | Zcash testnet untuk pembayaran dan notaris. Overpay memakai ZEC sungguhan (perlu dicek apakah ada sandbox) |
| Harga satu struk | 0,02 ZEC, tetap. Laporan caller: 0,02 ZEC per post |
| Penyimpanan di sisi pengguna | `localStorage` kunci `mockme.v1`. Tidak ada akun, login, atau email |

Tiga hal yang membuat mockme berbeda:

- **Pembayaran adalah kunci pesanan.** Tiap pesanan punya alamat shielded baru yang berlaku 15 menit.
- **AI hanya membaca, angka dari data.** AI lewat Overpay mengurai post menjadi koin, arah, target, dan tenggat. Pengguna memeriksa dan boleh mengubah hasilnya sebelum membayar. Semua harga datang dari CoinGecko atau dari perdagangan on-chain.
- **Struk tidak bisa diedit atau dihapus diam-diam.** Hash tiap struk masuk ke buku notaris berantai di Zcash, dengan viewing key yang dibuka untuk publik.

### Apa yang berubah dari PRD lama

| Topik | PRD lama | Sekarang (mengikuti FE) |
| --- | --- | --- |
| Urutan alur | Cek gratis, bayar, baru AI | Tempel post, **AI membaca dulu**, pengguna konfirmasi atau ubah, bayar, harga, notaris, memo |
| Meme coin | Token di chain Zcash (indexer `zindex`, Zebra) | Meme coin berpasangan ZEC di four.meme (BNB Chain), dengan kontrak, bonding curve, dan market cap |
| Harga struk | Sekitar $0,25 dalam ZEC | 0,02 ZEC tetap |
| ID struk | `rc_01JF…` | Nomor entri buku, misalnya `4127` |
| Tautan bagikan | `/r/{id}` | `mockme.app/r/{nomor}-{kunci}` |
| Konfirmasi pembayaran | 1 di testnet, 3 di mainnet | 3 konfirmasi (sekitar 75 detik per blok) |
| Publik atau privat | Ada di API, tidak ada di UI | Toggle "Show on Explore" di langkah New check, tombol Publish di struk |
| Halaman | Landing, check, struk, verify, ledger, caller | 17 rute, termasuk Explore, Report card, Restore, Settings, Ledger stats |
| PWA | Tidak ada | Bisa di-install, cache offline untuk struk tersimpan |

## PRD

mockme v1 menjawab satu pertanyaan trader: kalau saya ikut call ini waktu di-post, hasilnya berapa saat tenggat, dan apakah struknya bisa dipercaya.

### Masalah

- Caller di X memamerkan call yang menang dan menghapus yang kalah.
- Mengecek call itu repot: cari token yang persis, cari harga di menit post, lalu hitung puncak, terendah, dan harga saat tenggat.
- Alat yang ada butuh akun dan mencatat siapa mengecek token apa.
- Screenshot hasil cek gampang diedit.

### Pengguna

| Persona | Kebutuhan utama | Halaman utama |
| --- | --- | --- |
| Trader yang mau ikut call | Tahu hasil nyata call sebelum ikut beli | New check, Explore |
| Pengamat caller | Menilai satu caller dari banyak call | Report card |
| Caller yang jujur | Membuktikan call dengan struk yang tidak bisa diedit | Struk, Share |
| Juri dan auditor | Memastikan struk asli tanpa tahu siapa pembayarnya | Verify, Ledger |

### Tujuan

1. Satu struk selesai dalam satu sesi tanpa akun, dari tempel post sampai struk tampil.
2. Semua angka di struk bisa ditelusuri ke data CoinGecko atau ke perdagangan on-chain. AI tidak pernah mengarang angka.
3. Siapa pun bisa memverifikasi struk lewat buku notaris tanpa tahu siapa yang membayar.
4. mockme tidak menyimpan identitas, log siapa mengecek apa, atau isi permintaan AI.
5. Pengguna memilih sendiri apakah struknya tampil di Explore.

### Non-goals

- Bukan saran investasi, bukan sinyal trading, dan tidak menilai caller secara subjektif.
- Tidak ada akun, login email, atau dompet kustodian.
- Tidak membuat trade atau memegang dana pengguna di luar pembayaran struk.
- Tidak menilai token di chain selain ZEC dan meme coin berpasangan ZEC di four.meme.
- Tidak menyimpan isi permintaan AI atau memprofilkan pengguna.
- Tidak men-scrape x.com. Post dibaca lewat X API resmi, dan kalau gagal pengguna menempel teks atau screenshot.

### Scope v1

| Fitur | v1 | Setelah submit |
| --- | --- | --- |
| Input link X, teks, screenshot (OCR di perangkat) | Ya | Thread X panjang |
| Aset | ZEC (ZEC/USD) dan meme coin berpasangan ZEC di four.meme | Token Zcash native, ZSA |
| AI membaca post sebelum bayar, pengguna bisa mengubah koin, arah, target, tenggat | Ya | Model pilihan pengguna |
| Pilih pasar kalau ticker ZEC ambigu (ZEC/USD atau ZEC/BTC) | Ya | Lebih banyak pasangan |
| Checkout ZIP-321, alamat per pesanan, 15 menit | Ya, testnet | Mainnet |
| Kurang bayar, kedaluwarsa, refund | Ya | Refund otomatis |
| Struk: harga saat call, puncak, terendah, harga saat tenggat, hasil per $100 | Ya | Candle per menit bila ada sumber |
| Grafik harga penuh (rentang Call, 1D, 1W, All) + penjelasan langkah demi langkah | Ya | Gambar OG otomatis |
| Notaris hash-chain + viewing key publik | Ya | Anchor ke chain lain |
| Memo struk ke dompet (alamat opsional) | Ya | Dompet membaca struk langsung |
| Publik atau privat per struk | Ya | Pengelolaan massal |
| Explore: struk publik, top callers, filter, tab urut | Ya | Peringkat caller yang lebih kaya |
| Report card satu caller, sampai 10 post | Ya | Peringkat caller |
| Verify lewat ID, file, atau tautan | Ya | Verifikasi di dompet |
| Ledger publik + statistik | Ya | Anchor berkala |
| Restore: file, ID, atau memo | Ya | Sinkron antar perangkat tanpa akun |
| Settings: ekspor, alamat memo default, tampil USD, hapus data | Ya | Backup terenkripsi |
| PWA (install, offline untuk struk tersimpan) | Ya | Push notifikasi |
| SDK dan CLI verifikasi | CLI Rust dan SDK TypeScript | SDK Python |

### Peta halaman FE

| Rute | Halaman | Isi inti |
| --- | --- | --- |
| `/start` | Start | Dua kartu: Start a check, Bring back my receipts. Tiga poin: 0,02 ZEC per cek, tersimpan di perangkat, tanpa log |
| `/explore` | Explore | Top callers (10 kartu, carousel), tab urut, filter All / ZEC spot / Meme coins, tampilan List atau Grid |
| `/check` | New check | Langkah 1 tempel post (Link, Text, Screenshot), langkah 2 periksa hasil baca, pratinjau struk, toggle publik, tombol bayar |
| `/check/pay` | Pay | QR ZIP-321, alamat, hitung mundur, alamat memo opsional, status kurang bayar dan kedaluwarsa |
| `/check/making` | Making | Empat langkah: harga, hasil, notaris, memo |
| `/receipts` | My receipts | Daftar struk perangkat ini, filter All / Called it / Missed, ekspor |
| `/receipts/{n}` | Struk | Angka hasil, grafik mini, ringkas, detail koin, bukti notaris, Verify, Download, Publish, Share |
| `/receipts/{n}/chart` | Grafik | Grafik penuh, 4 kartu angka, langkah demi langkah, cara membaca grafik |
| `/report` | Report card | Sampai 10 link dari satu akun, ringkasan, tabel call |
| `/verify` | Verify | Tiga mode: ID, file, tautan |
| `/ledger` | Ledger | Tabel entri (5 per halaman), viewing key publik, status rantai |
| `/ledger/stats` | Ledger stats | Empat tile, grafik per hari, top callers 30 hari |
| `/restore` | Bring back receipts | File, ID, atau memo |
| `/settings` | Settings | Ekspor, memo default, tampil USD, status layanan, hapus data |
| `/offline`, `/unavailable`, 404 | Status | Halaman offline, layanan AI turun, tidak ditemukan |

Navigasi desktop: sidebar yang collapse secara default dan melebar saat di-hover. Navigasi phone: bar bawah dengan lima tab (Explore, Verify, New check, Ledger, Receipts). Pencarian ada di top bar (`/` atau Ctrl/Cmd+K) dan mencari nama caller, nomor ledger, atau koin.

### User stories

| ID | Sebagai | Saya ingin | Supaya | Prioritas |
| --- | --- | --- | --- | --- |
| US-01 | Trader | menempel link X, teks, atau screenshot | tidak menyalin data manual | P0 |
| US-02 | Trader | melihat hasil baca AI (koin, arah, target, tenggat) sebelum bayar dan mengubahnya | tidak membayar untuk salah baca | P0 |
| US-03 | Trader | memilih pasar kalau ticker ZEC ambigu | struk memakai pasar yang dimaksud caller | P0 |
| US-04 | Trader | membayar dengan scan QR ZEC tanpa akun | privasi | P0 |
| US-05 | Trader | melihat status pembayaran dan konfirmasi berjalan sendiri | tahu kapan struk diproses | P0 |
| US-06 | Trader | melunasi kekurangan ke alamat yang sama | tidak membayar ulang | P0 |
| US-07 | Trader | melihat harga saat call, puncak, terendah, harga saat tenggat, dan hasil per $100 | tahu hasil nyata call | P0 |
| US-08 | Trader | melihat grafik penuh dan cerita langkah demi langkah | memahami hasilnya | P1 |
| US-09 | Trader | memilih struk tampil di Explore atau privat | mengontrol siapa yang melihat | P0 |
| US-10 | Trader | membagikan struk dengan tautan dan kartu gambar | orang lain bisa mengecek | P0 |
| US-11 | Auditor | menempel ID, tautan, atau file struk | tahu struk tidak diedit dan tercatat di buku | P0 |
| US-12 | Auditor | membaca seluruh buku dan viewing key publik | tahu tidak ada struk yang dihapus | P0 |
| US-13 | Pengamat | membuat report card dari sampai 10 post satu caller | menilai caller | P1 |
| US-14 | Pengguna | membawa struk kembali dari file, ID, atau memo | tanpa login | P0 |
| US-15 | Pengguna | membuka struk tersimpan saat offline | tetap berguna tanpa jaringan | P1 |
| US-16 | Penjelajah | menelusuri struk publik per koin, hasil, dan urutan | menemukan call menarik | P1 |
| US-17 | Pengguna | meng-install mockme sebagai aplikasi | akses cepat di phone | P2 |

### Alur utama (sesuai stepper FE: Post, Confirm, Pay, Receipt)

1. **Post.** Pengguna menempel link X (dibaca otomatis 450 ms setelah link valid), teks, atau screenshot. Screenshot dibaca dengan OCR di browser dan tidak pernah dikirim ke server. Untuk screenshot, pengguna mengisi "Posted at (UTC)".
2. **Baca.** Server mengambil post lalu memanggil AI lewat Overpay. Hasil salah satu dari: ditemukan, ambigu, tanpa call, tautan tidak valid, tidak terbaca, atau layanan turun. Belum ada pembayaran.
3. **Confirm.** Hasil ditampilkan dalam empat sel (Coin, Direction, Target, Deadline) yang masing-masing bisa diedit. Untuk meme coin tampil tambahan: tempat trading, kontrak, bonding curve, market cap saat post. Pratinjau struk tampil di samping. Pengguna memilih apakah struk tampil di Explore (default mati).
4. **Pay.** Server membuat pesanan dan alamat shielded baru. QR ZIP-321 berlaku 15 menit. Menunggu, kurang bayar, kedaluwarsa, atau terlihat dan menunggu 3 konfirmasi.
5. **Receipt (Making).** Setelah lunas: ambil harga, hitung hasil, notaris di Zcash, kirim memo ke dompet (kalau ada alamat). Struk tampil di `/receipts/{n}`.

## Arsitektur

mockme terdiri dari web app, API publik, worker pipeline, dan layanan Zcash terpisah yang memegang kunci. Kunci dompet tidak pernah ada di proses yang menerima request dari internet.

| Komponen | Tugas | Memegang rahasia |
| --- | --- | --- |
| Web app (Next.js, PWA) | Semua halaman di atas, OCR screenshot, QR, penyimpanan lokal | Tidak |
| API | Membaca post (via worker), membuat pesanan, status SSE, membaca struk dan buku, daftar Explore | Tidak |
| Worker | Pipeline: ambil post, AI, harga, hasil, struk, notaris, memo | Kunci Overpay, CoinGecko, X API |
| Layanan Zcash (Rust) | Alamat per pesanan, pemindai chain, memo struk, refund, batcher notaris | Seed treasury dan seed buku |
| Adapter four.meme | Membaca perdagangan, kontrak, bonding curve, dan market cap meme coin dari BNB Chain | Tidak (RPC publik atau node sendiri) |
| Signer struk | Tanda tangan Ed25519 | Kunci tanda tangan |
| Postgres | Pesanan aktif, struk, entri buku, cache | Tidak ada data pribadi |
| lightwalletd | Akses chain Zcash | Tidak |

Keputusan arsitektur:

- **Dua akun Zcash dari dua seed.** Treasury menerima pembayaran. Akun buku notaris hanya menerima memo notaris, dan viewing key-nya dibuka untuk publik, jadi viewing key itu tidak bisa melihat pembayaran pengguna.
- **Satu arah data.** API hanya menulis job. Worker dan layanan Zcash membaca antrean.
- **Struk adalah dokumen mandiri.** Struk berisi angka, sumber, tanda tangan, dan posisi di buku, sehingga bisa diverifikasi tanpa server mockme.
- **Data pesanan dihapus otomatis** 24 jam setelah selesai. Yang tersisa hanya struk dan entri buku.
- **Penyimpanan di klien.** Struk milik pengguna tinggal di `localStorage` (`mockme.v1`: `receipts`, `settings`, `draft`, `payment`, `nextId`). Server tidak memegang daftar struk per pengguna.

## Stack dan layout repo

Monorepo pnpm + Turborepo. Bagian yang memegang kunci Zcash ditulis di Rust dengan librustzcash.

| Lapisan | Pilihan | Status |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, Tailwind v4, `motion`, `lucide-react` | Sudah berjalan di `mock-frontend` |
| State FE | Store ringan berbasis `useSyncExternalStore` + `localStorage` | Sudah berjalan |
| QR dan OCR | `qrcode` untuk ZIP-321, `tesseract.js` untuk screenshot | OCR di FE masih memakai teks contoh |
| PWA | `app/manifest.ts`, `public/sw.js`, ikon 192, 512, maskable, apple-touch | Sudah berjalan |
| API | Hono di Node 22, zod-openapi | Belum dibuat |
| Antrean | pg-boss di Postgres | Belum dibuat |
| Database | Postgres 16, Drizzle | Belum dibuat |
| Layanan Zcash | Rust, axum, tonic, `zcash_client_backend`, `zcash_client_sqlite`, `zip321` | Perlu dicek versi crate |
| Data harga ZEC | CoinGecko API | Batas paket Demo perlu dicek |
| Data meme coin | RPC BNB Chain untuk kontrak four.meme | Detail kontrak perlu dicek |
| Baca post X | X API v2, oEmbed sebagai cadangan | Biaya sudah dicek |
| AI | API inference Overpay | Format API perlu dicek |
| Tanda tangan dan hash | `@noble/ed25519`, `@noble/hashes`, `canonicalize` (JCS) | Pasti |
| Tes | Vitest, Playwright, `cargo test`, MSW | Pasti |
| Deploy | Vercel untuk web, Fly.io untuk API, worker, layanan Zcash | Pasti |

```
mockme/
  apps/
    web/          Next.js (isi mock-frontend)
    api/          Hono: REST + SSE
    worker/       pipeline job
    cli/          mockme verify, mockme ledger audit
  services/
    zec/          Rust: alamat, pemindai, memo, notaris
  packages/
    sdk/          klien API + verifikasi struk mandiri
    receipt/      skema struk, JCS, hash, tanda tangan
    notary/       format memo buku, rantai hash, audit
    zip321/       buat dan baca URI pembayaran
    pricing/      adapter coingecko dan fourmeme, hitung angka struk
    ai/           klien Overpay, prompt, skema hasil
    x-post/       waktu dari ID post, X API v2, oEmbed
    db/           skema Drizzle
    ui/           komponen dan token desain
  fixtures/       posts (50), receipts emas
  docs/           PRD.md, ARCHITECTURE, SECURITY, VERIFY
```

Batas antar package: `receipt` dan `notary` hanya bergantung pada `@noble/*` dan `canonicalize` supaya SDK verifikasi kecil. `worker` adalah satu-satunya pemakai `ai`, `pricing`, dan `x-post`. Layanan Zcash hanya bisa dipanggil lewat jaringan internal.

## Model data (kontrak bersama FE dan API)

Tipe ini sama dengan `lib/app/types.ts`. Field bertanda (+) belum ada di FE dan perlu ditambah.

### Coin

```ts
type Coin = {
  symbol: string;                 // "ZEC", "ZMOON"
  name: string;
  kind: "native" | "meme";
  pair: string;                   // "ZEC/USD", "ZMOON/ZEC"
  unit: "usd" | "zec";            // satuan harga yang ditampilkan
  venue?: string;                 // "four.meme, paired with ZEC"
  contract?: string;              // alamat kontrak BNB Chain, hanya meme
  curve?: string;                 // "38% filled, not graduated" atau "Graduated"
  marketCap?: string;             // market cap saat post
};
```

### Receipt (isi struk di FE)

```ts
type Receipt = {
  id: number;            // nomor entri buku (seq)
  caller: string;        // handle X tanpa @
  postedAt: string;      // ISO UTC
  text: string;          // teks post
  coin: Coin;
  direction: "long" | "short";
  targetLabel: string;   // "$1,000", "3x from the call", "under $400"
  targetMult: number;    // target sebagai kelipatan harga call
  deadline: string;      // ISO UTC, default posted_at + 7 hari
  callPrice: number;     // USD untuk ZEC, ZEC untuk meme
  peak: number;          // tertinggi antara post dan tenggat
  low: number;           // terendah antara post dan tenggat
  now: number;           // harga saat tenggat
  result: number;        // now/call (long) atau call/now (short)
  verdict: "called" | "missed";
  hitAt?: string;        // saat pertama target tercapai
  hash: string;          // SHA-256 struk, 64 hex
  prevHash: string;
  tx: string;            // txid notaris
  block: number;
  writtenAt: string;
  seed: number;          // bentuk garis grafik di FE sementara
  pendingNotary?: boolean;
  published?: boolean;   // selain true berarti privat
  // (+) xVerified?: boolean; editedFields?: ("coin"|"direction"|"target"|"deadline")[];
  // (+) flags?: ("thin_liquidity"|"gap"|"user_text")[]; accessKey?: string; ownerToken?: string;
};
```

Aturan angka:

- **Harga saat call:** titik harga pertama pada atau setelah waktu post (ZEC), atau perdagangan pertama setelah post (meme).
- **Puncak dan terendah:** nilai tertinggi dan terendah antara waktu post dan tenggat.
- **`now`:** harga pada tenggat. Kalau tenggat masih di masa depan, memakai harga terakhir dan struk ditandai `open` (+). FE belum menampilkan status ini.
- **`result`:** long = `now / callPrice`, short = `callPrice / now`. Hasil per $100 = `100 × result`.
- **`verdict`:** `called` kalau target tercapai kapan saja antara post dan tenggat (long: `peak ≥ callPrice × targetMult`, short: `low ≤ callPrice × targetMult`), selain itu `missed`. `hitAt` adalah saat pertama tercapai.
- **Semua waktu UTC.** Angka disimpan sebagai string desimal di API, dan diubah ke number di FE.

### Parsed, ParseResult

```ts
type Parsed = { caller; text; postedAt; coin: Coin; direction; targetLabel; targetMult; callPrice; deadline };

type ParseResult =
  | { status: "found"; parsed: Parsed }
  | { status: "ambiguous"; parsed: Parsed; options: { coin: Coin; note: string; volume: string }[] }
  | { status: "none"; caller: string; text: string }        // tidak ada call
  | { status: "invalid" }                                   // bukan link satu post X
  | { status: "unreadable" };                               // dihapus atau privat
```

### Payment, Draft, Settings

```ts
type PayStatus = "waiting" | "confirming" | "expired" | "underpaid" | "confirmed";
type Payment = { id; address; amount; received; confirmations; createdAt; expiresAt; status: PayStatus };
type Draft = { parsed: Parsed; memoAddress: string; publish?: boolean };
type Settings = { memoAddress: string; showUsd: boolean };
```

## Spesifikasi API

REST JSON di `/v1`, tanpa akun. Pemilik pesanan dibuktikan dengan `order_token` acak yang hanya dikembalikan sekali. Pemilik struk dibuktikan dengan `owner_token` yang dikembalikan sekali saat struk selesai dan disimpan di perangkat.

### Endpoint

| Method dan path | Dipakai oleh | Tugas | Auth |
| --- | --- | --- | --- |
| `POST /v1/reads` | New check | Membaca post dengan AI sebelum bayar. Mengembalikan `ParseResult` | Tidak, dibatasi per IP ter-hash |
| `POST /v1/orders` | New check, Continue to payment | Membuat pesanan dari hasil baca yang sudah dikonfirmasi | Tidak |
| `GET /v1/orders/{id}` | Pay | Status, jumlah diterima, konfirmasi | `order_token` |
| `GET /v1/orders/{id}/events` | Pay, Making | SSE: `quoted`, `payment_seen`, `underpaid`, `confirming`, `confirmed`, `pricing`, `notarizing`, `memo`, `done`, `notarize_delayed`, `failed`, `expired` | `order_token` lewat query |
| `POST /v1/orders/{id}/renew` | Pay, New payment request | Alamat baru dan 15 menit baru setelah kedaluwarsa | `order_token` |
| `DELETE /v1/orders/{id}` | Pay, Cancel and edit | Batal sebelum ada pembayaran terlihat | `order_token` |
| `POST /v1/orders/{id}/return-address` | Pay, Settings | Alamat shielded sekali pakai untuk memo struk dan refund | `order_token` |
| `GET /v1/receipts/{seq}` | Struk, Chart | Struk lengkap. Struk privat butuh `?key=` | Kunci akses untuk privat |
| `GET /v1/receipts/{seq}/series?range=call\|1D\|1W\|All` | Chart | Titik harga dan volume untuk grafik, ditambah titik call, puncak, terendah, akhir | Sama |
| `GET /v1/receipts/{seq}/card.png` | Share | Gambar kartu struk | Sama |
| `POST /v1/receipts/{seq}/publish` | Struk, Publish | Mengubah privat menjadi publik. Satu arah | `owner_token` |
| `GET /v1/receipts` | Explore | Struk publik. Query: `kind=all\|native\|meme`, `verdict=`, `sort=latest\|gain\|checked`, `cursor`, `limit` | Tidak |
| `GET /v1/explore/top-callers?window=7d&min_calls=3` | Explore | Top callers dari struk publik | Tidak |
| `GET /v1/search?q=` | Search | Caller, nomor ledger, atau koin, hanya struk publik | Tidak |
| `GET /v1/callers/{handle}` | Share report | Report card dari struk publik caller itu | Tidak |
| `POST /v1/reports` | Report card | Satu pesanan untuk 1 sampai 10 link dari satu akun | Tidak |
| `POST /v1/verify` | Verify | Memeriksa ID, tautan, atau isi file struk | Tidak |
| `POST /v1/restore` | Restore | Memeriksa file, ID, atau memo, lalu mengembalikan struk | Tidak |
| `GET /v1/ledger?before_seq=&limit=5` | Ledger | Entri buku, terbaru dulu | Tidak |
| `GET /v1/ledger/{seq}` | Ledger, Verify | Satu entri | Tidak |
| `GET /v1/ledger/head` | Ledger | Entri terakhir, jumlah entri, status rantai, viewing key publik | Tidak |
| `GET /v1/ledger/stats?range=24h\|30d\|all` | Ledger stats | Tile, deret per hari (Receipts, Callers, ZEC paid), top callers | Tidak |
| `GET /v1/quote` | New check, Pay | Harga struk dalam ZEC dan USD | Tidak |
| `GET /v1/health` | Settings, halaman unavailable | Status jaringan Zcash, AI, CoinGecko | Tidak |

### Membaca post sebelum bayar

```json
POST /v1/reads
{ "input": { "kind": "x_url", "value": "https://x.com/caller/status/1869..." } }
{ "input": { "kind": "ocr_text", "value": "…", "posted_at": "2026-12-18T14:02:00Z" } }
```

`kind` bisa `x_url`, `text`, atau `ocr_text`. Untuk `text` dan `ocr_text`, `posted_at` wajib karena waktu tidak bisa dihitung dari ID post.

Respons mengikuti `ParseResult` dengan tambahan:

```json
200 OK
{
  "read_id": "rd_01JF...",
  "expires_at": "2026-12-20T10:30:00Z",
  "status": "found",
  "parsed": {
    "caller": "caller", "text": "$ZEC breaks $1,000 this week. Loaded my bag.",
    "posted_at": "2026-12-18T14:02:00Z",
    "coin": { "symbol": "ZEC", "name": "Zcash", "kind": "native", "pair": "ZEC/USD", "unit": "usd" },
    "direction": "long", "target_label": "$1,000", "target_mult": "1.95",
    "call_price": "512.40", "deadline": "2026-12-25T14:02:00Z"
  },
  "caller_meta": { "x_verified": true, "text_source": "x_api_v2" }
}
```

- `ambiguous` membawa `options[]` dengan `coin`, `note` ("Priced in USD") dan `volume` 24 jam saat post.
- `none` membawa `caller` dan `text` supaya FE bisa menampilkan kutipan "No call found".
- `invalid` dan `unreadable` tidak membawa data lain. FE lalu menawarkan teks atau screenshot.
- `read_id` berlaku 30 menit dan menyimpan hasil baca, jadi pesanan tidak memanggil AI lagi.
- Respons `503 service_unavailable` memicu halaman "Checks are paused for a moment". Tidak ada yang ditagih.

### Membuat pesanan

```json
POST /v1/orders
{
  "read_id": "rd_01JF...",
  "confirmed": {
    "coin": { "symbol": "ZEC", "pair": "ZEC/USD" },
    "direction": "long",
    "target_label": "$1,000",
    "target_mult": "1.95",
    "deadline": "2026-12-25T14:02:00Z"
  },
  "edited_fields": ["target"],
  "publish": false,
  "return_address": null
}

201 Created
{
  "order_id": "ord_01JF...",
  "order_token": "ot_2k9...",
  "status": "waiting",
  "pay": {
    "address": "u1...",
    "amount_zec": "0.02000000",
    "usd": "9.43",
    "zip321_uri": "zcash:u1...?amount=0.02",
    "expires_at": "2026-12-20T10:45:00Z",
    "confirmations_required": 3
  }
}
```

`edited_fields` mencatat apa yang diubah pengguna dari hasil baca AI. Isinya masuk ke struk, jadi pembaca tahu angka mana yang bukan murni hasil AI. Server memeriksa ulang `confirmed` terhadap `read_id`. Perubahan koin hanya boleh ke koin yang didukung.

### Status pembayaran dan SSE

| Status FE | Event SSE | Arti |
| --- | --- | --- |
| `waiting` | `quoted` | Menunggu pembayaran, hitung mundur 15 menit |
| `underpaid` | `underpaid` | Jumlah kurang. Membawa `received_zec` dan `remaining_zec`. Sisanya dikirim ke alamat yang sama |
| `confirming` | `payment_seen`, `confirming` | Terlihat, membawa `confirmations` 0 sampai 3 |
| `confirmed` | `confirmed` | 3 konfirmasi. FE pindah ke `/check/making` |
| `expired` | `expired` | Tidak ada pembayaran lunas dalam 15 menit |

Tahap Making (empat langkah di FE) mengikuti event berikut:

| Langkah FE | Event | Catatan |
| --- | --- | --- |
| Get prices | `pricing` | Harga dari CoinGecko atau four.meme |
| Work out the result | `pricing` (selesai) | Puncak, terendah, harga saat tenggat, hasil per $100 |
| Notarize on Zcash | `notarizing`, lalu `notarize_delayed` kalau tertunda | Server mencoba ulang 10 menit. Kalau tetap gagal, hasil dikirim dengan `pending_notary: true` dan notaris selesai nanti |
| Send memo to your wallet | `memo` | Hanya kalau ada alamat memo |
| selesai | `done` | Membawa `seq`, `access_key`, `owner_token` |

### Struk, publik atau privat

Aturan ini menggantikan "sekarang semua struk terbuka" di prototipe.

| | Publik | Privat |
| --- | --- | --- |
| Tampil di Explore, top callers, report card, search | Ya | Tidak |
| Hash masuk buku notaris dan tampil di Ledger | Ya | Ya |
| Isi struk bisa dibuka | Siapa pun | Hanya dengan `access_key` di tautan |
| Verify dengan ID saja | Menampilkan isi | Hanya menjawab apakah entri ada dan hash cocok, tanpa isi |
| Bisa diubah | Tidak, tidak bisa ditarik | Ya, jadi publik lewat `POST /publish` |

`access_key` adalah 10 karakter acak (base32) yang dibuat server saat struk selesai. Tautan berbentuk `mockme.app/r/{seq}-{access_key}`. FE saat ini memakai 4 karakter hash (`4127-9f3a`), terlalu pendek dan bisa ditebak. Nomor entri berurutan, jadi tanpa kunci acak struk privat bisa ditebak. Struk publik tidak butuh kunci, tapi tautannya tetap memakai bentuk yang sama.

### Report card

```json
POST /v1/reports
{ "links": ["https://x.com/name/status/1", "…"], "publish": false, "return_address": null }

201 Created
{ "order_id": "ord_…", "order_token": "ot_…", "handle": "name", "count": 4,
  "pay": { "amount_zec": "0.08000000", "address": "u1…", "expires_at": "…" } }
```

- 1 sampai 10 link, semuanya harus dari akun yang sama (FE: "All posts must be from the same account").
- Harga 0,02 ZEC per post. Post yang tidak terbaca tidak ditagih (direfund atau menjadi kredit).
- SSE mengirim `report.progress { done, total }` per post, lalu `report.done`.
- Hasil: `rows[]` (struk per post), `failed[]` (post yang gagal dan alasannya), dan ringkasan: `hit_rate`, `avg_result`, `best`, `worst`, rentang tanggal.
- Setiap baris adalah struk biasa dan masuk buku. Tombol "Save receipts" menyimpannya ke perangkat. Tautan bagikan: `mockme.app/c/{handle}`.

### Verify

```json
POST /v1/verify
{ "kind": "id", "value": "4127" }
{ "kind": "link", "value": "mockme.app/r/4127-k3f9a2bd7q" }
{ "kind": "file", "receipt": { …isi file… } }

200 OK
{
  "outcome": "ok",
  "seq": 4127,
  "checks": [
    { "label": "Hash matches ledger entry #4127", "ok": true, "value": "9f2c…a1b2" },
    { "label": "Chained to entry #4126", "ok": true, "value": "77d0…c41f" },
    { "label": "Written on Zcash mainnet", "ok": true, "value": "block 3,184,220" }
  ],
  "receipt_summary": { "caller": "name", "coin": "ZEC", "result": "0.92", "written_at": "…" }
}
```

`outcome` bisa `ok`, `tampered`, `missing`, atau `bad`.

- `tampered` membawa `claimed_hash` dan `claimed_result` dari file, dan struk asli dari buku. FE menampilkan "The file says 3.12x. The ledger says 0.92x."
- `missing` membawa `head_seq`: "There is no ledger entry #5000 yet. The ledger is at #4127."
- `bad` membawa pesan yang bisa ditampilkan, misalnya "This is not a mockme share link" atau "Use a .json receipt exported from mockme".
- Untuk mode `file`, server menghitung ulang hash dari isi struk (JCS), memeriksa tanda tangan, lalu membandingkan dengan buku. FE prototipe hanya membandingkan field `hash` dengan buku, jadi isi yang diubah tapi `hash` dibiarkan tidak akan ketahuan. Ini harus diperbaiki di implementasi sebenarnya.
- Struk privat tanpa kunci hanya mendapat `receipt_summary: null`.

### Restore

```json
POST /v1/restore
{ "kind": "file", "file": { "app": "mockme", "version": 1, "receipts": [ … ] } }
{ "kind": "id", "value": "4127-k3f9a2bd7q" }
{ "kind": "memo", "value": "mockme:4127-k3f9a2bd7q,4128-m2n8p4q9ab" }
```

- File: `app` harus `"mockme"` dan `receipts` berupa array. Tiap struk dicek hash-nya terhadap buku. Kalau ada yang tidak cocok, seluruh impor ditolak dengan "This receipt was changed" dan nomor entrinya.
- ID: struk publik cukup dengan nomor. Struk privat butuh kunci.
- Memo: dimulai dengan `mockme:` diikuti daftar nomor (dengan kunci untuk yang privat), dipisah koma.
- Hasil `ok[]` berisi struk, atau `problem { kind, title, body, tampered }`.
- FE menyimpan hasil ke `localStorage`.

### Ledger dan statistik

`GET /v1/ledger/head`:

```json
{ "head_seq": 4127, "entries": 4127, "chain_intact": true, "viewing_key": "zxviews1…", "last_block": 3184220 }
```

`GET /v1/ledger?before_seq=4127&limit=5` mengembalikan entri terbaru dulu, masing-masing `{ seq, receipt_hash, prev_hash, written_at, txid, block }`. FE memakai 5 baris per halaman dan tombol Newer dan Older. Parameter `entry=N` di URL membuka halaman yang memuat entri itu.

`GET /v1/ledger/stats?range=30d`:

```json
{
  "tiles": {
    "receipts": { "value": 4127, "delta_pct": 12.4 },
    "callers": { "value": 1802, "delta_pct": 8.1 },
    "hit_rate": { "value": 18.6, "delta_pct": -2.3 },
    "zec_paid": { "value": "82.54" }
  },
  "per_day": { "receipts": [96, 112], "callers": [43, 50], "zec_paid": [1.92, 2.24] },
  "top_callers": [{ "caller": "moon_dev", "calls": 58, "hit_rate_pct": 58, "avg_result": "1.18" }]
}
```

Statistik hanya memakai angka agregat. `callers` adalah jumlah handle berbeda, dihitung dari struk yang sudah ada, bukan dari log pengguna.

### Explore

`GET /v1/receipts?kind=meme&sort=gain&limit=20`:

```json
{ "items": [ { …Receipt… , "checks": 312 } ], "next_cursor": "…" }
```

| Tab FE | `sort` | Definisi |
| --- | --- | --- |
| Latest | `latest` | `posted_at` terbaru |
| Called it | `latest` + `verdict=called` | |
| Missed | `latest` + `verdict=missed` | |
| Biggest gains | `gain` | `result` terbesar |
| Most checked | `checked` | Jumlah struk yang diterbitkan untuk post yang sama, dihitung dari buku. Bukan jumlah tampilan dan bukan log siapa yang melihat |

`GET /v1/explore/top-callers`: `{ caller, calls, avg_result, best_receipt, x_verified }`. Syarat minimal 3 call dari struk publik (`min_calls`, bisa diatur). Tanpa syarat ini, satu call beruntung bisa menjadi peringkat 1. FE saat ini belum menerapkan syarat itu.

### Error

```json
{ "error": { "code": "underpaid", "message": "Received 0.0150 ZEC, expected 0.0200 ZEC", "retryable": true } }
```

| Kode | Arti |
| --- | --- |
| `invalid_input` | Post kosong, terlalu panjang, atau bukan link satu post X |
| `post_unreadable` | Post dihapus atau privat. FE menawarkan teks atau screenshot |
| `no_call_found` | AI tidak menemukan call. Dari `/reads`, belum ada tagihan |
| `ambiguous_asset` | Ticker cocok dengan lebih dari satu pasar. Pengguna memilih |
| `service_unavailable` | Overpay tidak menjawab. Tidak ada tagihan |
| `read_expired` | `read_id` habis (30 menit). Baca ulang |
| `expired` | Kuotasi habis. Pakai `renew` |
| `underpaid` | Kurang bayar. Lunasi sisanya ke alamat yang sama |
| `out_of_scope` | Token di luar ZEC dan meme coin berpasangan ZEC di four.meme |
| `price_unavailable` | Tidak ada data harga di waktu post |
| `notarize_delayed` | Hasil siap, buku belum tertulis. Dicoba ulang 10 menit |
| `rate_limited` | Terlalu banyak permintaan dari sumber yang sama |
| `receipt_private` | Struk privat dan kunci tidak ada atau salah |
| `not_found` | Nomor entri tidak ada |

### API internal layanan Zcash

Hanya bisa diakses worker dari jaringan privat. API publik tidak memanggilnya.

| Method dan path | Tugas |
| --- | --- |
| `POST /internal/addresses` | Isi pool alamat saat di bawah 50 |
| `GET /internal/payments?since_height=` | Pembayaran terdeteksi per alamat, dengan jumlah dan konfirmasi |
| `POST /internal/memos` | Kirim memo struk ke alamat pengguna |
| `POST /internal/notary/append` | Tambah hash struk ke batch notaris |
| `POST /internal/refunds` | Refund ke alamat yang diberi pengguna |
| `GET /internal/status` | Tinggi blok, saldo, antrean |

### Kontrak yang dipakai FE sekarang

FE sudah tidak punya data dummy. Semua layar membaca dari API lewat proxy `/api/mockmee/*` (lihat `lib/app/api.ts`). Hal yang FE asumsikan dan harus disamakan backend:

- **Auth order:** header `Authorization: Bearer {order_token}`. Struk milik sendiri memakai `owner_token` dengan cara yang sama.
- **Status order lewat polling, bukan SSE.** FE memanggil `GET /v1/orders/{id}` tiap 2,5 sampai 3 detik. Responsnya: `status` (`waiting|underpaid|confirming|confirmed|expired|failed`), `received_zec`, `remaining_zec`, `confirmations`, `confirmations_required`, `expires_at`. Setelah `confirmed` ada `stage` (`pricing|computing|notarizing|memo|done`), `notarize_delayed`, dan saat `done` ada `receipt { seq, access_key, owner_token, pending_notary }`. SSE tetap boleh ditambah nanti.
- **Renew:** `POST /v1/orders/{id}/renew` mengembalikan state order yang sama ditambah `pay` baru.
- **Report:** `POST /v1/reports` membuat order. State-nya memakai `GET /v1/orders/{id}` dengan tambahan `progress { done, total }`. Setelah `stage: "done"`, hasilnya di `GET /v1/reports/{order_id}` berisi `rows[]` (struk) dan `failed[] { link, reason }`.
- **Daftar struk** (`GET /v1/receipts`) dan **top callers** membawa `x_verified`, `checks` dan `spark[]` (sekitar 30 titik) supaya baris daftar tidak perlu satu request per baris.
- **Grafik:** `GET /v1/receipts/{seq}/series?key=` mengembalikan `{ points: [{ t: ISO, p: "harga" }] }`. FE menentukan indeks call, puncak, dan terendah dari titik-titik itu.
- **Link struk:** `/receipts/{seq}-{access_key}`. Struk publik juga boleh dibuka dengan `{seq}` saja.
- **Koin:** FE tidak lagi menawarkan ganti koin sendiri. Koin hanya berubah lewat pilihan `options[]` saat hasil baca `ambiguous`.
- **Screenshot:** OCR belum ada di FE. Pengguna mengetik teks dari screenshot, lalu dikirim sebagai `ocr_text` dengan `posted_at`.
- **Postingan `text` dan `ocr_text`** wajib `posted_at` (UTC, format `YYYY-MM-DD HH:mm` di input, dikirim sebagai ISO).

## Tabel Postgres

| Tabel | Kolom utama | Disimpan |
| --- | --- | --- |
| `reads` | `id`, `post_text`, `parsed` (JSONB), `x_verified`, `expires_at` | 30 menit |
| `orders` | `id`, `token_hash`, `status`, `read_id`, `confirmed` (JSONB), `edited_fields`, `publish`, `pay_address`, `diversifier_index`, `amount_zat`, `received_zat`, `confirmations`, `expires_at`, `return_address` (terenkripsi), `receipt_seq`, `created_at` | 24 jam setelah selesai |
| `address_pool` | `address`, `diversifier_index`, `order_id`, `used_at` | Ikut pesanan |
| `receipts` | `seq`, `version`, `body` (JSONB), `hash`, `signature`, `published`, `access_key_hash`, `owner_token_hash`, `caller_handle`, `x_verified`, `post_sha256`, `created_at` | Selamanya |
| `ledger_entries` | `seq`, `prev_hash`, `receipt_hash`, `entry_hash`, `txid`, `block_height`, `status` | Selamanya |
| `reports` | `order_id`, `handle`, `receipt_seqs`, `failed` | Ikut pesanan |
| `price_cache` | `asset`, `source`, `resolution`, `ts`, `price` | 7 hari |
| `credits` | `code_hash`, `amount_zat`, `expires_at`, `used_at` | 30 hari |
| `pgboss.*` | Antrean | 1 hari |

Tidak ada tabel pengguna, IP, user agent, atau isi permintaan AI. `post_text` ada di `reads` dan `orders` hanya selama pesanan berjalan. Teks yang tampil di struk adalah teks post publik di X dan ikut dalam `receipts.body`, jadi pembaca struk tidak bergantung pada post yang masih ada. Untuk struk privat, `body` tidak bisa dibaca tanpa `access_key`.

### Skema struk v1 (isi yang di-hash)

```json
{
  "v": 1, "seq": 4127, "issued_at": "2026-12-20T10:02:00Z",
  "post": { "url": "https://x.com/caller/status/1869...", "caller": "caller", "caller_x_verified": true,
            "posted_at": "2026-12-18T14:02:00Z", "posted_at_source": "x_snowflake",
            "text": "$ZEC breaks $1,000 this week. Loaded my bag.", "text_source": "x_api_v2", "text_sha256": "9f2c..." },
  "call": { "coin": { "symbol": "ZEC", "kind": "native", "pair": "ZEC/USD", "unit": "usd" },
            "direction": "long", "target_label": "$1,000", "target_mult": "1.95",
            "deadline": "2026-12-25T14:02:00Z", "extracted_by": "overpay:<model>", "edited_fields": ["target"] },
  "prices": { "source": "coingecko_market_chart_range", "resolution": "5m",
              "call": "512.40", "peak": { "v": "588.10", "at": "…" }, "low": { "v": "467.00", "at": "…" },
              "at_deadline": "471.30", "hit_at": null, "flags": [] },
  "result": { "multiple": "0.92", "usd_100": "91.98", "verdict": "missed" },
  "ledger": { "prev_hash": "a1b2..." },
  "sig": { "alg": "ed25519", "key_id": "mk1", "value": "base64..." }
}
```

Hash struk = SHA-256 dari JCS seluruh objek tanpa `sig`. `seq` ditetapkan saat entri buku dialokasikan. Untuk meme coin, `coin` membawa `venue`, `contract`, `curve`, `market_cap`, dan `prices` memakai `source: "fourmeme_trades"`, satuan ZEC per token, plus USD dari ZEC/USD pada menit yang sama.

## Desain Zcash

Zcash dipakai di empat tempat: bayar, memo struk, notaris, audit.

### Akun dan kunci

| Akun | Seed | Isi | Siapa yang melihat |
| --- | --- | --- | --- |
| Treasury | A | Menerima pembayaran, mengirim memo dan refund | Hanya layanan Zcash |
| Buku notaris | B | Menerima memo notaris dari dirinya sendiri | Siapa saja, lewat viewing key publik |

### Pembayaran per pesanan

1. Layanan Zcash menurunkan alamat unified dari treasury dengan diversifier index berurutan dan menyimpannya di pool. Alamat berisi receiver Orchard dan Sapling.
2. Jumlah ZEC tetap 0,02 (`RECEIPT_PRICE_ZEC`), dengan perkiraan USD dari CoinGecko. Kuotasi berlaku 15 menit.
3. QR berisi `zcash:{alamat}?amount=0.0200` (ZIP-321). Tidak ada kode pesanan di memo. Alamatnya yang menjadi kunci pesanan.
4. Pemindai mendekripsi note masuk dengan viewing key treasury dan mencocokkan ke diversifier index pesanan.
5. `confirming` muncul saat transaksi terlihat. `confirmed` setelah 3 konfirmasi (sekitar 75 detik per blok).
6. Kurang bayar: status `underpaid`, sisanya dikirim ke alamat yang sama dalam jendela 15 menit yang sama.
7. Kedaluwarsa: alamat lama tidak lagi dihitung. `renew` memberi alamat baru.
8. Lebih bayar di atas 10% menjadi kode kredit.

Refund: Zcash shielded tidak menyimpan alamat pengirim. Teks FE "the partial amount goes back to you minus the network fee" hanya benar kalau pengguna memberi alamat balik di langkah Pay atau Settings. Tanpa alamat, sisa dana menjadi kode kredit. Teks di FE perlu menyebut syarat ini.

### Memo struk

Kalau ada alamat memo (dari kolom di Pay atau default di Settings), layanan Zcash mengirim jumlah terkecil yang diizinkan dengan memo. Baris pertama adalah penanda yang dibaca halaman Restore:

```
mockme:4127-k3f9a2bd7q
ZEC long to $1,000: 0.92x at the deadline ($100 → $91.98)
ledger #4127  verify: mockme.app/r/4127-k3f9a2bd7q
```

Memo untuk beberapa struk (report card) menulis `mockme:4127-k3f9a2bd7q,4128-m2n8p4q9ab` di baris pertama. Batas memo 512 byte (ZIP-302), fee mengikuti ZIP-317 dan ditanggung dari harga struk.

### Buku notaris hash-chain

```latex
entry\_hash_n = \mathrm{SHA256}(\texttt{"mockme-ledger-v1"} \,\|\, seq_n \,\|\, entry\_hash_{n-1} \,\|\, receipt\_hash_n)
```

`seq` adalah u64 big-endian. Sebelum entri pertama, hash sebelumnya adalah 32 byte nol. Tiap entri dikirim sebagai output shielded ke alamat buku dengan memo `mockme-ledger:v1:{seq}:{prev_entry_hash}:{receipt_hash}`. Satu transaksi membawa sampai 20 entri. Viewing key buku dipublikasikan di `/v1/ledger/head`, tampil di halaman Ledger dengan tombol salin, dan di README.

Struk dianggap final setelah transaksi notarisnya terkonfirmasi. Sebelum itu struk tampil dengan status "Notarizing" (`pendingNotary`), dan memo ditunda sampai buku tertulis.

| Upaya curang | Kenapa ketahuan |
| --- | --- |
| Mengedit angka struk | Hash tidak cocok dengan `receipt_hash` di memo on-chain |
| Menghapus struk | Seq bolong atau `prev_hash` berikutnya tidak cocok |
| Menulis ulang sejarah | Harus mengubah transaksi yang sudah masuk blok |
| Tidak menotariskan struk | Pemegang struk punya seq dan tanda tangan tapi entrinya tidak ada. Itu bukti pelanggaran |
| Dua entri dengan seq sama | Auditor menandai duplikat. Entri pertama di chain yang berlaku |

Buku tidak membuktikan bahwa harga CoinGecko benar. Buku hanya membuktikan struk tidak berubah dan tidak ada yang dihapus.

### Verifikasi

1. **Cepat (halaman Verify):** server menghitung ulang hash, memeriksa tanda tangan, mencocokkan dengan entri buku, dan memeriksa rantai ke entri sebelumnya.
2. **Audit penuh:** pindai semua blok dengan viewing key buku dan susun ulang rantai (`mockme ledger audit`).
3. **Tanpa mockme:** CLI dan SDK memakai lightwalletd mana saja. Halaman Verify menautkan ke verifier terbuka.

## Integrasi AI Overpay

AI hanya mengubah teks post menjadi data terstruktur. Aset dan angka dicek kode.

| Hal | Status |
| --- | --- |
| API inference Overpay hanya menerima teks | Sudah dibaca |
| Butuh akun Overpay dan bearer token | Sudah dibaca |
| Biaya model ditambah sekitar 20%, dibayar ZEC | Sudah dibaca |
| Format request, daftar model, JSON mode, sandbox, kebijakan penyimpanan prompt | Perlu dicek |

### Konsekuensi alur baru

Karena AI membaca sebelum pembayaran, mockme menanggung biaya AI untuk pembacaan yang tidak berlanjut ke pembayaran. Pengamannya:

- Batas permintaan `/v1/reads` per IP ter-hash (di memori, tidak ditulis ke disk).
- Hasil baca di-cache per `post_sha256` selama 30 menit, jadi post yang sama tidak memanggil AI dua kali.
- Teks maksimal 2.000 karakter. Panggilan AI punya batas waktu 20 detik dan dicoba ulang sekali.
- Kalau AI tidak menjawab, `/v1/reads` mengembalikan `service_unavailable` dan FE menampilkan halaman "Checks are paused for a moment".

### Pipeline

1. Ambil post (link X lewat X API v2, atau teks yang ditempel).
2. Bersihkan: buang link pelacak, batasi 2.000 karakter, jangan kirim data pesanan ke AI.
3. Panggil AI dengan prompt sistem tetap.
4. Validasi dengan zod. Kalau tidak valid, ulangi sekali.
5. `quote_span` harus potongan persis dari teks post, kalau tidak hasil ditolak.
6. Kode menghitung `target_mult`: untuk target dolar, `target_usd / call_price`. Untuk target kelipatan ("3x"), nilainya langsung.
7. Kode mengisi `deadline` default 7 hari setelah post bila post tidak menyebut tenggat, lalu mengisi `call_price` dari data harga.
8. Hasil dikembalikan ke pengguna untuk dikonfirmasi. Perubahan pengguna dicatat sebagai `edited_fields`.

### Keluaran AI

```json
{
  "has_call": true,
  "asset": "zec",
  "mentions": [{ "kind": "cashtag", "value": "$ZEC" }],
  "direction": "long",
  "target": { "kind": "price", "value": "1000" },
  "deadline": { "kind": "relative", "value": "P7D" },
  "quote_span": "$ZEC breaks $1,000 this week",
  "confidence": 0.86
}
```

- `asset` bisa `zec` atau `meme`. Untuk `meme`, `mentions` berisi ticker atau alamat kontrak. Kode mencocokkannya ke four.meme.
- Kata kunci pendek seperti "short", "under", "below", "dump", "fade" menandai arah `short`. Prototipe FE memakai pola ini sebagai pengganti AI, dan AI sungguhan harus memberi hasil setara atau lebih baik.
- Target dolar ("$1,000"), kelipatan ("3x"), dan "under $400" semuanya didukung.

### Evaluasi

Set `fixtures/posts` berisi 50 post: call ZEC jelas, ZEC dengan target dan tenggat, meme coin four.meme dengan ticker atau kontrak, ticker ambigu, post sarkas, post tanpa call, call di token yang tidak didukung, dan upaya prompt injection. Target akurasi aset dan arah minimal 90%, dan nol angka karangan.

## Mesin harga

Semua angka struk dihitung kode dengan aturan yang tertulis di struk.

| Angka | ZEC | Meme coin (four.meme) |
| --- | --- | --- |
| Sumber | CoinGecko `coins/zcash/market_chart/range` | Perdagangan kontrak four.meme di BNB Chain |
| Satuan | USD | ZEC per token, dengan USD dari ZEC/USD CoinGecko pada menit yang sama |
| Harga saat call | Titik pertama pada atau setelah waktu post | Perdagangan pertama setelah post |
| Puncak dan terendah | Titik tertinggi dan terendah | Perdagangan tertinggi dan terendah |
| Harga saat tenggat | Titik terdekat sebelum tenggat | Perdagangan terakhir sebelum tenggat |
| Target tercapai | Titik pertama yang menyentuh target | Perdagangan pertama yang menyentuh target |
| Hasil per $100 | Long: 100 × harga tenggat ÷ harga call. Short: 100 × harga call ÷ harga tenggat | Sama |
| Info tambahan struk | Tidak ada | Kontrak, status bonding curve ("38% filled, not graduated" atau "Graduated"), market cap saat post |
| Celah data | Tidak ada titik dalam 2 jam: `gap` | Tidak ada perdagangan 24 jam setelah post: `gap` |
| Pasar sepi | Tidak berlaku | Kurang dari 5 perdagangan dalam rentang: `thin_liquidity` |

Catatan penting:

- **Resolusi CoinGecko.** Langkah Making di FE tertulis "1,440 one-minute candles from CoinGecko". Interval 1 dan 5 menit untuk masa lalu hanya ada di paket Enterprise. Dengan paket biasa, ZEC memakai titik 5 menit untuk 24 jam terakhir dan titik per jam untuk yang lebih lama. Teks FE perlu diubah menjadi "price history from CoinGecko" kecuali ada sumber candle per menit.
- **Meme coin tipis.** FE sudah menampilkan peringatan: "Meme coins move fast and trade thin. We price the call from the first trade after the post, so the call price can be rough." Peringatan ini tetap dan `thin_liquidity` ditambah sebagai chip di struk.
- **Grafik.** FE menggambar garis dari seed sebagai pengganti. Implementasi sebenarnya memakai titik harga dari `GET /v1/receipts/{seq}/series`, dengan rentang `call` (sedikit sebelum call sampai akhir), `1D`, `1W`, dan `All`. Garis harus melewati angka call, puncak, terendah, dan akhir di struk. Volume tampil di bawah grafik bila datanya ada.
- **Atribusi.** Halaman yang menampilkan data CoinGecko memuat "Price data by CoinGecko" dengan logo, dan sidebar juga memuatnya.

### Penjelasan di halaman grafik

Halaman grafik membuat cerita dari angka struk, bukan dari AI:

- Ringkas satu kalimat ("ZEC rose 15% after the call, then fell. It never got near $1,000.").
- Empat langkah: post, titik tertinggi, titik terendah, tenggat. Ada langkah tambahan "target reached" kalau `called`.
- Kartu "Price at the call / Highest after the call / Lowest after the call / Price at the deadline".
- Peringatan bila target jauh di luar rentang harga: "The target was $1,000, about 95% above the call price…".

## Membaca post X

Waktu post dihitung dari ID post (Snowflake). Teks, penulis, dan status verified diambil lewat X API v2 (`user.fields=verified`).

| Urutan | Sumber | Memberi | Catatan |
| --- | --- | --- | --- |
| 1 | ID post | Waktu post sampai milidetik | Selalu dipakai |
| 2 | X API v2 `GET /2/tweets/:id` | Teks lengkap, penulis, `verified`, riwayat edit | Sumber utama |
| 3 | oEmbed publik | Teks dan tanggal | Cadangan |
| 4 | Teks atau screenshot dari pengguna | Teks | Struk ditandai `user_text`, tidak masuk Explore dan report card |

```latex
posted\_at_{ms} = \lfloor id / 2^{22} \rfloor + 1288834974657
```

### Centang verified

Centang biru di FE (Explore, kartu top caller, baris tabel) adalah centang akun X. Aturannya:

- Datanya `x_verified` dari X API saat struk dibuat. Disalin ke struk sebagai `caller_x_verified`.
- Teks tooltip: "Verified on X". Tidak ada klaim bahwa mockme memverifikasi caller.
- Penanda mockme sendiri adalah chip "Notarized" dan nomor entri buku di struk.
- FE sekarang memakai daftar contoh (`VERIFIED` di `lib/app/data.ts`). Implementasi sebenarnya membaca dari struk.

### Kasus khusus

- **Post dihapus:** `unreadable`. Pengguna menempel teks atau screenshot. Struk ditandai belum dicek di X dan tidak masuk report card.
- **Post diedit:** struk memakai versi ID yang ditempel dan mencatat riwayat edit.
- **Teks tanpa link:** waktu tidak bisa dipercaya. Pengguna mengisi "Posted at (UTC)" dan struk ditandai `posted_at_source: user_input`.
- **Report card** hanya memakai post yang dibaca lewat X API. Post yang gagal dibaca dikeluarkan dari laporan dan tidak ditagih.

## Keamanan dan privasi

| Data | Dipakai untuk | Disimpan |
| --- | --- | --- |
| Teks post | AI dan hash struk | Selama pesanan berjalan. Teks publik ikut di struk |
| Screenshot | OCR di browser | Tidak pernah keluar dari perangkat |
| Alamat bayar pesanan | Mendeteksi pembayaran | Dihapus bersama pesanan |
| Alamat memo atau refund | Memo dan refund | Terenkripsi, dihapus bersama pesanan |
| IP | Batas permintaan | Hanya di memori, di-hash dengan garam harian |
| Struk publik | Explore, report card, Verify | Selamanya |
| Struk privat | Verify, tautan berkunci | Selamanya, isinya hanya terbaca dengan kunci |
| Daftar struk milik pengguna | Halaman My receipts | Hanya di `localStorage` perangkat |

| Ancaman | Kontrol |
| --- | --- |
| Seed bocor | Seed hanya di secret manager dan layanan Zcash. Saldo treasury kecil dan disapu ke dompet dingin |
| API diretas | API tidak memegang seed atau kunci tanda tangan |
| Prompt injection lewat post | Post diperlakukan sebagai data, AI tanpa tools, keluaran divalidasi, `quote_span` harus ada di teks |
| Pengguna mengubah hasil baca AI | Perubahan tercatat di `edited_fields` dan tampil di struk |
| AI mengarang angka | Angka dihitung kode |
| Struk privat ditebak lewat nomor berurutan | `access_key` acak 10 karakter di tautan. Verify dengan ID saja tidak membuka isi |
| Pemalsuan file struk | Hash dihitung ulang dari isi, tanda tangan dicek, lalu dicocokkan dengan buku |
| Penyalahgunaan `/reads` karena biaya AI ditanggung mockme | Batas per IP ter-hash, cache per hash post |
| Pelacak pihak ketiga | Tidak ada analytics. Font dan file OCR di-host sendiri. CSP ketat |
| Log hosting merekam IP | Matikan log request di Vercel dan Fly, atau buang IP di edge |

Klaim "No logs" di halaman Start berarti: tidak ada log siapa mengecek apa, dan angka agregat (jumlah struk, jumlah handle) dihitung dari struk, bukan dari permintaan. Batas yang jujur:

- Teks post dikirim ke Overpay dan penyedia modelnya saat AI dipanggil. Klaim privasi mockme tidak mencakup apa yang mereka simpan.
- X melihat server mockme saat post dibaca, bukan pengguna.
- Demo berjalan di testnet. Mainnet butuh review keamanan.

## PWA

| Bagian | Isi |
| --- | --- |
| Manifest | `app/manifest.ts`: nama `mockme`, `start_url` `/start`, mode `standalone`, warna `#0a0a0a`, dua shortcut (New check, My receipts) |
| Ikon | 192 dan 512 (any), 512 (maskable), apple-touch 180, dibuat oleh `scripts/gen-pwa-icons.mjs` dari `app/icon.svg` |
| Service worker | `public/sw.js`. Halaman: jaringan dulu, cadangan cache lalu `/offline`. File statis (`/_next/static`, `/icons`, `/landing`): cache dulu. Permintaan non-GET dan `/api/` tidak disentuh |
| Pendaftaran | Hanya di build production (`components/pwa.tsx`) |
| Offline | Halaman `/offline`: "Your saved receipts still open. New checks, the ledger and verification need a connection." Struk di `localStorage` tetap terbuka |
| iOS | `appleWebApp` aktif, `viewportFit: cover` |

## Tampilan dan perilaku FE yang harus dijaga

- **Tema:** gelap saja. Token: `bg #0a0a0a`, `surface #131313`, `surface-2 #1b1b1b`, `surface-3 #242424`, `teal #17a3a5`, `up #3dd68c`, `down #ff5f5f`, `warn #f5b942`. Kartu tanpa border.
- **Ikon navigasi:** Solar rounded. Outline saat tidak aktif, terisi saat aktif. Ikon "Bring back receipts" memakai Biskit folder-upload.
- **Sidebar desktop:** collapse secara default, melebar saat di-hover sebagai overlay tanpa menggeser konten, bisa disematkan terbuka. Tooltip nama menu muncul di mode ikon.
- **Responsif:** desktop, tablet, phone (di bawah 760 px). Phone memakai bar bawah dan header yang hilang saat scroll turun.
- **Zoom halaman:** `--page-zoom` sekitar 0,72 sampai 0,9 di atas 1024 px.
- **Scrollbar halaman:** gelap, tipis (8 px). Carousel top callers menyembunyikan scrollbar kecuali saat di-hover dan memudar di tepi kiri dan kanan.
- **Kursor:** pointer di semua elemen yang bisa diklik.
- **Waktu:** semua UTC.
- **Koin:** logo ZEC resmi untuk ZEC. Meme coin memakai tanda inisial dengan warna per ticker.

## Testing

| Jenis | Yang diuji |
| --- | --- |
| Unit hash dan tanda tangan | JCS stabil, hash struk emas, satu digit diubah langsung gagal |
| Unit rantai notaris | Hash entri sama di TypeScript dan Rust, seq bolong, duplikat, `prev_hash` salah |
| Unit ZIP-321 | URI dibuat dan dibaca sama, jumlah desimal |
| Unit harga | Long dan short, target tercapai, celah data, `thin_liquidity`, hasil per $100 |
| Unit waktu post | Waktu dari ID Snowflake cocok dengan contoh nyata |
| Evaluasi AI | 50 post: koin, arah, target, tenggat, prompt injection |
| Kontrak API | Respons sesuai skema untuk semua endpoint di atas, semua kode error |
| Layanan Zcash offline | Penurunan alamat, pencocokan note ke pesanan, memo 512 byte |
| End to end lokal | Playwright: tempel, baca, konfirmasi, bayar (tiruan), struk, bagikan, Verify, Restore |
| End to end testnet | Bayar TAZ, struk, memo balik, entri notaris terkonfirmasi, CLI verify lolos |
| Uji pemalsuan | Ubah satu angka, hapus satu entri, tukar urutan: semua ditolak |
| Uji privasi struk | Struk privat tanpa kunci tidak membuka isi lewat Verify, Explore, Search, atau Ledger |

FE sudah punya kata kunci demo untuk menjangkau tiap keadaan (hanya di dev): `deleted` atau `private` (tidak terbaca), `nocall` atau `notoken` (tanpa call), `two` atau `both` (ambigu), `zmoon` atau `meme` (meme coin), `down` (layanan turun), `?demo=notarize-fail` di halaman Making. Tes e2e memakai keadaan ini lewat mock API yang sama.

## Deployment

| Service | Tempat | Catatan |
| --- | --- | --- |
| `web` | Vercel | Rute OG, header CSP, service worker |
| `api` | Fly.io | Log request dimatikan |
| `worker` | Fly.io | Rahasia Overpay, CoinGecko, X API |
| `zec` | Fly.io | SQLite dompet di volume, seed dari secrets, hanya jaringan `.internal` |
| `postgres` | Fly Postgres atau Neon | Backup harian, tanpa data pribadi |
| lightwalletd | Server testnet publik | Alamat perlu dicek |
| RPC BNB Chain | Penyedia RPC publik atau node sendiri | Untuk adapter four.meme |

Variabel lingkungan utama:

| Variabel | Dipakai oleh |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | web (tujuan tombol Open App di landing) |
| `DATABASE_URL` | api, worker |
| `ZEC_NETWORK`, `LIGHTWALLETD_URL`, `TREASURY_SEED`, `LEDGER_SEED`, `LEDGER_BIRTHDAY_HEIGHT` | zec |
| `ZEC_SERVICE_URL`, `ZEC_SERVICE_TOKEN` | api, worker |
| `RECEIPT_SIGNING_KEY`, `RECEIPT_KEY_ID` | worker |
| `OVERPAY_API_KEY`, `OVERPAY_MODEL` | worker |
| `COINGECKO_API_KEY` | api, worker |
| `X_API_BEARER_TOKEN` | worker |
| `BSC_RPC_URL`, `FOURMEME_TOKEN_MANAGER` | worker |
| `RECEIPT_PRICE_ZEC` (default `0.02`), `CONFIRMATIONS` (default `3`), `ORDER_TTL_MIN` (default `15`) | api, zec |

CI: lint, typecheck, Vitest, `cargo test`, Playwright di setiap PR. Merge ke `main` membuat preview Vercel dan deploy staging. Tag `v*` men-deploy produksi setelah tes e2e testnet lolos.

## Rencana rilis

| Fase | Isi | Kriteria selesai |
| --- | --- | --- |
| F0 Fondasi | Monorepo, `receipt`, `notary`, `zip321`, skema database, CI | Tes hash dan rantai lolos di TypeScript dan Rust |
| F1 Loop bayar | Layanan Zcash, SSE, layar Pay dan Making tersambung | Bayar TAZ, status berubah sendiri sampai `confirmed` |
| F2 AI dan harga | `x-post`, `ai`, `pricing` (CoinGecko dan four.meme), layar New check tersambung | 50 post evaluasi mencapai target, struk tampil dengan angka nyata |
| F3 Notaris dan Verify | Batch notaris, viewing key, Ledger, Verify, Restore, CLI | Uji pemalsuan ditolak semua |
| F4 Siap submit | Memo, refund dan kredit, Explore, Report card, publik atau privat, README, SECURITY, video demo | Satu alur penuh terekam dengan txid testnet yang bisa dicek |
| Dipotong dulu | Report card, memo balik, kartu OG otomatis, top callers | Tidak menghalangi submit |
| Setelah submit | Review keamanan, mainnet, SDK Python, candle per menit | |

FE sudah selesai untuk semua halaman di atas dengan data tiruan di `lib/app/mock.ts` dan `lib/app/store.ts`. Pekerjaan berikutnya adalah mengganti tiruan itu dengan panggilan ke endpoint di bagian "Spesifikasi API" tanpa mengubah tampilan.

## Keputusan yang masih terbuka

Selisih antara FE sekarang dan konsep ini. Tiap baris perlu dipilih sebelum implementasi backend.

| # | Selisih | Usulan |
| --- | --- | --- |
| 1 | Harga 0,02 ZEC di FE sekitar $9,4 pada harga ZEC di demo. PRD lama menargetkan sekitar $0,25 | Pertahankan sebagai nilai awal yang bisa diatur (`RECEIPT_PRICE_ZEC`). Hitung ulang dari biaya AI, X API, CoinGecko, dan fee ZIP-317 |
| 2 | Meme coin di FE adalah four.meme (BNB Chain), sedangkan PRD lama hanya menilai token di chain Zcash | Ikuti FE untuk v1. Pasar meme coin Zcash native dicatat sebagai pekerjaan sesudah submit |
| 3 | Langkah Making di FE menyebut candle satu menit dari CoinGecko | Ubah teks menjadi "price history from CoinGecko", atau tambah sumber candle |
| 4 | Tautan bagikan di FE `{nomor}-{4 hex}` bisa ditebak | Ganti dengan kunci acak 10 karakter |
| 5 | Explore dan Verify di FE membuka isi struk hanya dari nomor | Terapkan aturan publik atau privat di API (lihat bagian struk) |
| 6 | Top callers di FE tanpa syarat jumlah call | Tambah syarat minimal 3 call dan tampilkan jumlah call |
| 7 | Verify file di FE hanya membandingkan field `hash` | Hitung ulang hash dari isi dan periksa tanda tangan |
| 8 | Teks refund di Pay menjanjikan pengembalian dana tanpa alamat balik | Jelaskan syarat alamat balik, atau beri kode kredit |
| 9 | Struk dengan tenggat di masa depan belum punya status | Tambah status `open` (+) atau tolak tenggat di masa depan |
| 10 | OCR di FE memakai teks contoh | Pasang `tesseract.js` dan uji kualitas pada screenshot X |
| 11 | Centang verified di FE memakai daftar contoh | Baca dari X API, simpan di struk |
| 12 | Format memo `\d{4}` di Restore hanya cocok untuk 4 digit | Ubah ke pola `mockme:{seq}-{kunci}` dengan seq berapa pun |

## Yang perlu dicek

- [ ] Format API inference Overpay: path, kompatibilitas OpenAI, model, JSON mode, sandbox, kebijakan penyimpanan prompt.
- [ ] Versi crate Zcash terbaru dan dukungan kirim Orchard dengan memo.
- [ ] Alamat server lightwalletd testnet yang aktif, dan apakah `GetMempoolStream` cukup untuk `payment_seen`.
- [ ] Batas riwayat dan batas request per menit paket Demo CoinGecko untuk `market_chart/range`.
- [ ] Kontrak four.meme di BNB Chain: alamat TokenManager, event perdagangan, cara membaca bonding curve, status "graduated", dan pasangan ZEC.
- [ ] Apakah ada sumber candle ZEC per menit yang gratis dan bisa dicek ulang.
- [ ] Apakah oEmbed publik X masih mengembalikan teks tanpa login, dan cara X menagih user lewat `expansions=author_id`.
- [ ] Dompet testnet yang bisa membayar URI ZIP-321 ke alamat unified dan mengimpor viewing key buku.
- [ ] Pengaturan mematikan log IP di Vercel dan Fly.io.
- [ ] Fee ZIP-317 untuk batch notaris 20 output.

## Sumber

- [buildz.cash toolkit dan aturan](https://buildz.cash), salinan 19 Des 2026
- [lightwalletd](https://github.com/zcash/lightwalletd), [librustzcash](https://github.com/zcash/librustzcash), [ZIPs](https://zips.z.cash)
- [CoinGecko coin market chart range](https://docs.coingecko.com/reference/coins-id-market-chart-range), dibaca 20 Des 2026
- [Harga pay-per-use X API](https://docs.x.com), dibaca 20 Des 2026
- [Applied Zcash App Patterns](https://appliedzcash.com)
- [Desain mockme di Figma](https://www.figma.com/design/hCeImg6T2YF2vCppc8GtvC)
