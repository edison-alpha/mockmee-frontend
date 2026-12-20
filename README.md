<div align="center">

<img src="./app/icon.svg" alt="" width="68" height="68" />

# mockme

**Turn a ZEC price call on X into a verifiable receipt.**

See whether the price reached its target before the deadline, with a chart and a signed record you can share.

[How it works](#how-it-works) · [Scoring](#how-the-numbers-are-made) · [Quick start](#run-locally) · [Project status](#project-status) · [FAQ](#faq)

![Next.js 16](https://img.shields.io/badge/Next.js-16-111111?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-067A96?logo=tailwindcss&logoColor=white)
![Zcash testnet](https://img.shields.io/badge/Zcash-testnet-F4B728?logo=zcash&logoColor=161616)

</div>

---

<div align="center">
  <img src="./public/landing/art-candles.svg" alt="Price chart illustration" width="30%" />
  <img src="./public/landing/art-receipt.svg" alt="Mockme receipt illustration" width="30%" />
  <img src="./public/landing/art-report-card.svg" alt="Caller report card illustration" width="30%" />
</div>

## What is mockme?

mockme checks whether a **ZEC price call on X** reached its target within the window shown on the receipt. It puts the post, the price chart, and the verdict in one record. The backend signs the receipt and links it to the previous entry in its ledger.

## Why it matters

A price screenshot can capture the best moment of a call while leaving out the entry price, the deadline, or what happened afterward. A mockme receipt shows both whether the target was reached **during the window** and where the price stood **when the window ended**. Those are separate results. The price can reach its target and then reverse before the deadline.

## How it works

1. **Submit a post.** Paste a link to one X post, enter its text and original timestamp in UTC, or attach a screenshot and transcribe its text. No mockme account is required.
2. **Review the call.** Check the direction, target, and deadline before checkout. The backend records changes to the extracted fields in `edited_fields`.
3. **Complete checkout.** In wallet mode, scan the QR code or copy the testnet payment details into your wallet. The frontend polls the order for payment confirmation and receipt progress.
4. **Read the result.** Open the receipt and its price chart. Export a copy, share the private link, or publish the receipt to Explore.

## What you can do

| Page | What it does |
| --- | --- |
| **New check** (`/check`) | Review a single ZEC call, complete checkout, and open the receipt and its price chart. |
| **Report card** (`/report`) | Submit 1 to 10 X posts from one account. See the resulting receipts together and the reason for each post that could not be scored. |
| **Explore** (`/explore`) | Browse public receipts, search by caller, and see results based on published checks. |
| **Verify** (`/verify`) | Look up a receipt by ID, share link, or exported JSON file and check it against the backend ledger. |
| **Ledger** (`/ledger`) | Browse receipt hashes and their links to previous entries. See aggregate activity in **Ledger stats** (`/ledger/stats`). |
| **My receipts** (`/receipts`) | Reopen receipts saved to this browser and export them together as JSON. |
| **Restore** (`/restore`) | Recover a receipt from an export or its full reference. The form also accepts an existing mockme memo. |
| **Settings** (`/settings`) | Export saved receipts, change display preferences, or clear browser-local data. |

## How the numbers are made

| Field | How the backend calculates it |
| --- | --- |
| **Call price** | The first available ZEC/USD sample at or after the post time, within the check window. |
| **Target** | The call price multiplied by the confirmed target multiple. The reader can interpret a USD target, percentage move, or multiple. |
| **Peak and low** | The highest and lowest observed price samples in the window. |
| **Verdict** | A long call is **Called** if a sample reaches or exceeds the target. A short call is **Called** if a sample reaches or falls below it. Otherwise the verdict is **Missed**. |
| **Now** | The last sample inside the check window, at or before the deadline shown on the receipt. |
| **Result** | `now ÷ call price` for a long call and `call price ÷ now` for a short call. The displayed `$100 at the call` figure scales this multiple by 100. |

For example, a long call starts at **$100** with a **$120** target. If the sampled price reaches **$125** and ends the window at **$95**, the receipt shows **Called** and a result of **0.95×**.

### Check window and coverage

- The backend accepts posts up to **364 days** old and windows between **2 hours and 30 days** after the post. It starts with a seven-day window when the reader finds no deadline.
- If the original deadline is still ahead and enough time has elapsed, the backend can shorten the proposed window to the latest complete hour it accepts. The signed receipt retains the originally requested deadline when the window was shortened.
- A check requires at least two samples and rejects gaps greater than two hours. A price move between samples may be absent from the verdict.

## Where the data comes from

| Source | Used for |
| --- | --- |
| **X** | The backend derives the post timestamp from an X link's post ID. It tries the X API when configured and can fall back to public oEmbed. Text and timestamp supplied directly are recorded as user input. |
| **AI reader and rules** | An optional model extracts the asset, direction, target, and deadline. The backend falls back to a rules-based reader and records which one produced the result. |
| **CoinGecko history** | `/coins/zcash/market_chart/range` provides the ZEC/USD samples used for scoring and the receipt chart. The backend fetches history in 30-day chunks and caches it in PostgreSQL. |
| **CoinGecko spot price** | `/simple/price` provides the USD estimate for a ZEC checkout quote. The receipt uses the historical samples from its own window. |

## Zcash checkout

In wallet mode, each order gets a fresh Orchard-only Unified Address on Zcash testnet and a ZIP-321 payment request. Zallet tracks the payment and its confirmations. The backend defaults to **0.02 testnet ZEC per submitted post** and **three confirmations** in wallet mode. Both values are configurable. A report order is priced by the number of links submitted, and links that cannot be scored are listed in the results.

| Backend mode | Behavior |
| --- | --- |
| `wallet` | Creates a shielded testnet invoice. Requires a synced Zebra node and an initialized Zallet wallet on the backend. |
| `free` | Confirms orders without a wallet payment and applies a per-client rate limit. Use this mode for local checkout testing. |
| `off` | Disables new check and report orders. Existing receipt and ledger lookups remain available. |

## Receipt verification and privacy

- **Web verification.** Enter a receipt ID, full share link, or web JSON export in **Verify**. The backend checks the receipt hash and issuer signature, and confirms the link to the previous ledger entry. For a file, it also compares supported receipt fields with the stored entry.
- **Independent verification.** The [Mockmee SDK](https://github.com/mockmee/mockmee-sdk) verifies the signed JSON envelope using an issuer public key you trust. Get the envelope from `GET /v1/receipts/{seq}/signed` and the issuer key from `GET /v1/signing-key` on the trusted backend. For a private receipt, include its access key as `?key=...` on the envelope request. The app's **Download** button creates a web export for verification and restore in the app.
- **Private by default.** The full private receipt requires its access key. The public ledger still exposes the entry ID, hash, previous hash, and timestamp. Anyone with the full private link can open the receipt.
- **Publishing and backups.** Publishing requires the owner token and makes the receipt discoverable in Explore. Publishing is one-way. Saved receipts are kept in the current browser, and exports for private receipts may include their access keys.

## Project status

mockme is a **testnet prototype**. The current backend scores **ZEC** calls. The landing page uses illustrative receipts.

Signed receipts are available in the backend ledger. **On-chain receipt anchoring and outgoing wallet memos are pending.** Current receipts carry `pending_notary: true`, an empty transaction ID, and block `0`. A receipt can pass the backend's integrity checks while that status is pending.

## Run locally

### Frontend

Use Node.js **20.9 or newer** and pnpm. The landing page can run on its own. Receipt and checkout pages need a running Mockmee API.

```sh
git clone https://github.com/mockmee/mockmee-frontend.git
cd mockmee-frontend
pnpm install --frozen-lockfile
```

If you have a running backend, create or update `mockmee-frontend/.env.local` with its origin. Use the scheme, host, and port, without an API path.

```dotenv
MOCKMEE_API_ORIGIN=http://127.0.0.1:8080
```

| Variable | Purpose |
| --- | --- |
| `MOCKMEE_API_ORIGIN` | Server-side origin of the Go API. The frontend forwards browser requests from `/api/mockmee/*` to this origin. |
| `NEXT_PUBLIC_APP_URL` | Optional destination for the landing page's **Open App** links. Defaults to `/start`. |

```sh
pnpm dev
```

Open the [landing page](http://localhost:3300) or the [app](http://localhost:3300/start). Restart the dev server after changing `.env.local`.

### Local backend and free checkout

Use Go **1.24 or newer** and a running PostgreSQL database. If you already have a reachable backend, use its origin in the frontend configuration and skip this setup. [Backend setup reference](https://github.com/mockmee/mockmee-backend#run-and-deploy).

In a separate terminal, clone the backend and copy its environment template. The commands below use a POSIX shell.

```sh
git clone https://github.com/mockmee/mockmee-backend.git
cd mockmee-backend
cp .env.example .env
```

Set `DATABASE_URL` to your local PostgreSQL connection string and `MOCKMEE_SIGNING_SEED_HEX` to a persistent 32-byte seed encoded as hex. For a new local database, generate the seed once and keep it in the backend's `.env` so receipts continue to verify after restarts.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use `MOCKMEE_PAYMENT_MODE=free` to run checks without a testnet wallet. The backend initializes its tables on startup.

```sh
set -a
. ./.env
set +a
go run .
```

With both services running, check that the frontend proxy returns a health response with `status: "running"` and `payment_mode: "free"`.

```sh
curl http://localhost:3300/api/mockmee/v1/health
```

### Try a check

1. Open [New check](http://localhost:3300/check) and select **Text**.
2. Enter `$ZEC will hit 2x within 1 week.` Set **Posted at (UTC)** to eight days ago in `YYYY-MM-DD HH:mm` format so the week has passed.
3. Select **Read the post**, review the extracted target and deadline, and create the order. With free checkout, the app can proceed when it receives confirmation from the backend.
4. Open the receipt and its chart. Use **Verify** to check the receipt against the ledger.

### Checks and production build

```sh
pnpm typecheck
pnpm build
pnpm start
```

`pnpm start` serves the production build on port `3300`.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| The proxied health URL returns `404` | Check that `MOCKMEE_API_ORIGIN` is set in the frontend environment and restart the dev server. |
| Checks or checkout return `503` | Open the proxied health URL. If it responds, inspect `checkout_enabled` and the backend logs for pricing, post-reading, or wallet errors. If it fails, check that the frontend server can reach the configured API origin. |
| The X post cannot be read | Use a link to an individual public post, or enter the text and original UTC timestamp manually. |
| The post is too new or has no usable price data | Use an older ZEC call with a concrete target and enough history for the proposed window. |
| A private receipt opens in one browser only | Use the full private reference with its access key, or restore it from an export. A receipt number alone does not grant access to the details. |

## How the frontend connects to the API

The browser sends requests to `/api/mockmee/*` on the frontend origin. A rewrite in [`next.config.ts`](./next.config.ts) forwards those requests to the Go API. PostgreSQL stores orders, receipts, and cached historical prices. The backend handles the external calls to X, CoinGecko, the optional AI reader, and Zallet in wallet mode.

| Operation | Backend endpoints |
| --- | --- |
| Service status and checkout quote | `GET /v1/health`, `GET /v1/quote` |
| Read a post and follow an order | `POST /v1/reads`, `POST /v1/orders`, `GET /v1/orders/{id}` |
| Create and retrieve a report card | `POST /v1/reports`, `GET /v1/reports/{id}` |
| Open a receipt and its chart | `GET /v1/receipts/{seq}`, `GET /v1/receipts/{seq}/series` |
| Browse the ledger, verify, and restore | `GET /v1/ledger`, `POST /v1/verify`, `POST /v1/restore` |

Order polling uses the bearer token returned when the order was created. The production frontend also registers a service worker that caches the app shell and static assets. Backend calls still require a connection.

## Project structure

| Path | Contents |
| --- | --- |
| [`app/`](./app/) | Landing page, app routes, styles, and install manifest. |
| [`components/`](./components/) | Landing sections, app screens, and shared UI. |
| [`lib/app/`](./lib/app/) | API client, receipt types, and browser-local state. |
| [`public/`](./public/) | Artwork, app icons, and service worker. |
| [`docs/PRD.md`](./docs/PRD.md) | Product requirements and technical design. |

## FAQ

<details>
<summary><b>Can I check a post about another coin?</b></summary>

The current scoring backend only supports ZEC. Use a post that states a concrete price target and direction.

</details>

<details>
<summary><b>Can a call reach its target and still end below its starting price?</b></summary>

Yes. The verdict uses any sampled price in the window. The result multiple uses the last sample in that window, so a later reversal can change the multiple while the verdict stays **Called**.

</details>

<details>
<summary><b>What do I need to keep if I switch browsers?</b></summary>

Export your receipts from **My receipts** or **Settings**, then import the file in **Restore**. You can also keep the full private reference, including its access key, to reopen a private receipt.

</details>

<details>
<summary><b>Does a verified receipt mean it was recorded on Zcash?</b></summary>

Web verification checks the backend ledger and reports the anchoring status. Current receipts can verify with `pending_notary: true` while the hash is still awaiting an on-chain write.

</details>

## Repositories

| Repository | Role |
| --- | --- |
| [mockmee-frontend](https://github.com/mockmee/mockmee-frontend) | This web app, built with Next.js, React, TypeScript, and Tailwind CSS. |
| [mockmee-backend](https://github.com/mockmee/mockmee-backend) | Go API for post parsing, historical prices, checkout, and the receipt ledger. |
| [mockmee-sdk](https://github.com/mockmee/mockmee-sdk) | Rust SDK and CLI for independent receipt verification. |
| [mockmee-packages](https://github.com/mockmee/mockmee-packages) | Shared Rust crates for receipt verification and Zcash payment requests. |

## Attribution

Historical and spot prices come from [CoinGecko](https://www.coingecko.com/). Shielded checkout uses the [Zcash testnet](https://z.cash/).
