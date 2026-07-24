# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager: **bun — canary channel** (see `bun.lock`). Use `bun install` / `bunx`. This project deliberately runs on bun canary (≥ 1.4.0-canary; trialing the new runtime — ~18% faster cold `next build` measured here). Local: `bun upgrade --canary`. CI pins the same channel via `oven-sh/setup-bun` with `bun-version: canary` in the deploy workflow — keep the two in sync. If canary breaks, `bun upgrade --stable` locally and flip the workflow pin back.

```bash
bun install              # install deps
bun run dev              # next dev on http://localhost:4242
bun run build            # next build
bun run start            # next start on :4242
bun run lint             # eslint .
bun run typecheck        # tsc --noEmit
node scripts/screenshot.mjs            # full-page + section + mobile screenshots → ./screenshots
URL=http://localhost:4242 node scripts/screenshot.mjs   # override target
```

The dev server is hard-pinned to **port 4242** in `package.json` — the screenshot script defaults to that port too, so keep them in sync if you change it.

There is no test runner. Playwright is installed only to power `scripts/screenshot.mjs` (visual QA), not for `*.spec` tests.

## Architecture

Next.js **16** App Router + React **19** + Tailwind **v4**. PETTO dog-food e-commerce demo: storefront at `/` plus a 6-page admin UI at `/admin` — no API routes, no DB, no auth yet (Supabase is on the roadmap; product data is static in `src/app/products-data.ts`, admin mock data in `src/app/admin/_data.ts`).

**Page composition** ([src/app/page.tsx](src/app/page.tsx)) wraps everything in `CartProvider` and renders `DemoBanner → Navbar → CartDrawer → Hero → FeedCalculator → ProductGrid → Atelier → Footer` from `src/components/landing/`, plus a `PetStore` JSON-LD block. Cart state (subscription pricing, localStorage `petto:cart:v1`) lives in [src/lib/cart-context.tsx](src/lib/cart-context.tsx).

**Styling system** lives in [src/style/globals.css](src/style/globals.css), not in a `tailwind.config`. Tailwind v4 uses `@theme inline` with CSS variables for the entire design system:
- Colors are defined in **OKLCH** under `:root` (light) and `.dark` (dark). The starter palette is a neutral slate/blue with `TODO(brand)` markers — replace `--primary` and `--accent` (in both `:root` and `.dark`) with brand values.
- Custom utilities `shadow-ios`, `shadow-ios-lg`, `shadow-glow-primary` defined via `@utility`.
- Reusable classes: `glass`, `nav-glass`, `ios-card`, `bg-mesh-primary`, `bg-grid`, `marquee-mask`, `scrollbar-hide`. Prefer these over re-implementing the effect.
- Animations `fade-in-up` and `marquee` are declared as `--animate-*` theme tokens.

**Fonts** are loaded in [src/app/layout.tsx](src/app/layout.tsx) and exposed as CSS variables wired into `--font-sans` / `--font-display` / `--font-serif` in globals.css:
- `--font-line-seed` — local `LINESeedSansTH` woff2 in `public/fonts/LINESeedSans/` (Thai). Primary body font; if the woff2 files are missing, Thai rendering breaks.
- `--font-jakarta` (Plus Jakarta Sans), `--font-instrument-serif`, `--font-outfit` — Google Fonts.

**Path alias**: `@/*` → `./src/*` (tsconfig.json). `cn()` helper in [src/lib/utils.ts](src/lib/utils.ts) is `clsx` + `tailwind-merge`.

**Client vs server**: section components that use `motion/react`, `useState`, or scroll listeners (`Navbar`, `Hero`, `FAQ`) are marked `"use client"`. The page itself is a server component — keep new sections server-rendered unless they truly need client APIs.

**Animations**: use the `motion` package (formerly Framer Motion) — `import { motion } from "motion/react"`. Respect `prefers-reduced-motion` (already handled globally in `globals.css`).

**Icons**: `lucide-react`.

**UI primitives**: shadcn/ui via the CLI. Configuration in `components.json` points to `src/style/globals.css` and aliases under `@/components/ui`. Add primitives with `bunx --bun shadcn@latest add <name>` — the resulting files land in `src/components/ui/`. Baseline ships with `button`, `card`, `accordion`.

**Locale**: `<html lang="th">`, OG locale `th_TH`. Copy is Thai by default — keep language consistent when editing UI strings unless the project goes multi-locale.

## Conventions specific to this repo

- Section components live in `src/components/landing/` as one PascalCase file per section, exported by name (not default).
- Brand marks (logo etc.) in `src/components/marks/`.
- Client state stays in React context (`cart-context.tsx`) — no global state library, no data fetching yet; Supabase will replace the static data files when the backend lands.

## Deploy

Deploys go to **Vercel via GitHub Actions** ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)), running on the self-hosted org runner. All deploy steps live **inline in the workflow yml** (explicit-steps style — no `scripts/deploy.sh` wrapper; this repo's owner prefers it that way). Each successful deploy auto-bumps a `vX.Y.Z` git tag (baked into the bundle as `NEXT_PUBLIC_APP_VERSION`, shown in the footer) and publishes a GitHub Release from that tag. Deploy from `main` only (`feature → dev → main` gate); first run of a newly-wired workflow is always a manual `workflow_dispatch`. Never deploy manually. The `Jenkinsfile` is a dead tombstone — Jenkins was retired org-wide 2026-07-09; don't resurrect it.
