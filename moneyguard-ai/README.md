# MoneyGuard AI

A chat-first personal finance guardrail app.

## Features

- Onboarding setup
- Custom spending categories
- Custom monthly limits
- Chat-based spending input
- Auto category detection using keywords
- Budget warnings
- Debt tracking
- Transaction history
- Local browser storage

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown in your terminal.

## Build for production

```bash
npm run build
```

The production files will be created in the `dist` folder.

## Deploy to Vercel

1. Upload this folder to GitHub.
2. Go to Vercel.
3. Import the GitHub repo.
4. Framework preset: Vite.
5. Build command: `npm run build`.
6. Output directory: `dist`.
7. Deploy.

## Important note

This MVP stores user data only in the browser using localStorage. For real public users, connect Supabase or Firebase so users can log in and keep their data across devices.
