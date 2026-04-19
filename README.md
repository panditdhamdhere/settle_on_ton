# Settle

Cross-token settlement on **TON**: pay from one asset, route through **STON.fi**, deliver what the recipient wants. Built for experimentation with [`@ston-fi/sdk`](https://docs.ston.fi/developer-section/dex/sdk), [`@ston-fi/api`](https://api.ston.fi), and [**TonConnect**](https://docs.ton.org/develop/dapps/ton-connect/overview).

## Stack

- Next.js (App Router), React, Tailwind CSS v4  
- `@ston-fi/sdk` · `@ston-fi/api` · `@ton/ton` · `@tonconnect/ui-react`

## Prerequisites

- Node.js 20+ recommended  
- npm (ships with Node)

## Setup

Clone the repo, install dependencies, and copy the environment template.

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
npm install
cp .env.example .env.local
```

Edit `.env.local` if needed:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_TON_NETWORK` | First-visit default: `testnet` or `mainnet` (the **Testnet / Mainnet** control on `/swap` saves to `localStorage` and overrides on the next visit) |
| `NEXT_PUBLIC_APP_URL` | Origin for TonConnect (use your deployed URL on Vercel) |
| `NEXT_PUBLIC_TONCENTER_API_KEY` | Optional Toncenter quota |
| `NEXT_PUBLIC_TON_HTTP_ENDPOINT` | Optional custom TON HTTP JSON-RPC |

Run the development server:

```bash
npm run dev
```

- Landing: [http://localhost:3000](http://localhost:3000)  
- Swap UI: [http://localhost:3000/swap](http://localhost:3000/swap)

## Scripts

```bash
npm run dev    # Development server
npm run build  # Production build
npm run start  # Serve production build
npm run lint   # ESLint
```

## Deploy (Vercel)

1. Push this repo to GitHub and import the project in [Vercel](https://vercel.com).  
2. Set environment variables to match `.env.example` (at minimum `NEXT_PUBLIC_APP_URL` to your production URL).  
3. Deploy; TonConnect uses `/api/tonconnect-manifest` so the wallet manifest follows your domain.

## Notes

- **Testnet:** STON’s REST API targets mainnet; the app uses documented testnet router/jettons when `NEXT_PUBLIC_TON_NETWORK=testnet`. Use testnet wallets and small amounts.  
- **Mainnet:** Set `NEXT_PUBLIC_TON_NETWORK=mainnet` for API-driven quotes and swaps with real funds—verify everything in your wallet before confirming.

## Disclaimer

This repository is sample software for learning and hackathon-style demos. It is not investment, legal, or financial advice. Use at your own risk.
