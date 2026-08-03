This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

### Dev auto-login

When running on `localhost` / `127.0.0.1` / `[::1]` in development, owner
routes (`/dashboard`, `/invoices`, `/tenants`, `/properties`, `/settings`)
auto-sign you in as the seed dev owner (`owner@dev.local`). No clicks, no
copy-paste — just open the URL and you're in.

The proxy (`src/proxy.ts`) is a no-op unless every safety check passes:
`NODE_ENV=development` + no `VERCEL` env + loopback host. Production
deploys, even preview deploys, never trigger it. To disable locally, set
`DEV_AUTO_LOGIN=false` in `.env`.

Requires the dev owner to exist (run `pnpm db:seed` if not).

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
