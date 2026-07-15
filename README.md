# QINIX Production

QINIX production application with the original responsive landing experience and the retained compliance platform frontend, Supabase authentication, dashboard, billing, team, regulatory, legal, documentation, and public-page functionality.

## Requirements

- Node.js 22
- npm 10.9.8 or newer within npm 10

## Run locally

```bash
npm install
npm run dev
```

## Production verification

```bash
npm run verify
```

## Production build

```bash
npm run build
npm run preview
```

## Language switching

The QINIX language selector uses translations bundled in the source code. It does not load Google Translate or another translation API. The selected language is stored locally and remains active across public, authentication, and dashboard routes. Selecting English restores the original English content.

## Configuration

The existing public Supabase browser configuration is included as a fallback so the application can start without creating a local `.env` file. Environment variables can still override those public values for another Supabase project. Private server secrets are not included and must remain configured in the Supabase project or deployment platform.

## GitHub and Vercel

`node_modules`, build output, local environment files, logs, and Vercel local metadata are excluded through `.gitignore`. Vercel uses `npm run build`, outputs `dist`, and rewrites application routes to `index.html`.

## npm registry

This project is locked to the public npm registry through `.npmrc` and `package-lock.json`.
Run from the project root:

```bash
npm install
npm run dev
```

## Brand system

The application uses the supplied QINIX brand guide as its visual source of truth:

- Primary green `#055D51`
- Deep green `#014330`
- Accent green `#20946E`
- Authority dark `#202020`
- White `#FFFFFF`
- Premium focus yellow `#FBBF24`
- Poppins for product and marketing typography
- JetBrains Mono only for code, coordinates and technical metadata

Official horizontal logo, app icon, favicon/PWA icons and social preview assets are stored under `public/brand` and `public/`.
