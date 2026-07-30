# PETTO — For the long walk 🐕

> **อาหารคู่ใจหมา · สำหรับการเดินไกล** — เว็บ e-commerce ร้านอาหารสุนัขพรีเมียมสไตล์ "Bangkok dog-food atelier" (ธีม retro-pet-magazine) พร้อมหลังบ้าน admin ครบ 6 หน้า

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Bun](https://img.shields.io/badge/runtime-Bun-f9f1e1?logo=bun&logoColor=black)
![Deploy](https://img.shields.io/badge/deploy-Vercel%20·%20GHA-000?logo=vercel)
![Versioning](https://img.shields.io/badge/versioning-SemVer%20vX.Y.Z-success)

โปรเจกต์นี้ตั้งต้นจาก `hound_landing` แล้ว rebrand เป็น **PETTO** เพื่อพัฒนาเป็นระบบขายอาหารสัตว์แปรรูปของลูกค้า — เป้าหมายปลายทางคือ **Next.js + Supabase + Vercel** ตอนนี้อยู่ระหว่างพัฒนา (หน้าเว็บ + admin เป็น UI พร้อม mock data, ยังไม่ต่อ backend)

- **Production (แผน):** https://petto.uplifttech.dev
- **Dev:** http://localhost:4242

---

## สารบัญ

- [Quick start](#quick-start)
- [คำสั่งที่ใช้บ่อย](#คำสั่งที่ใช้บ่อย)
- [ฟีเจอร์](#ฟีเจอร์)
- [โครงสร้างโปรเจกต์](#โครงสร้างโปรเจกต์)
- [สถาปัตยกรรมและ convention](#สถาปัตยกรรมและ-convention)
- [Design system](#design-system)
- [Deploy & Release (GHA → Vercel)](#deploy--release-gha--vercel)
- [Roadmap](#roadmap)
- [License และ font licensing](#license-และ-font-licensing)

## Quick start

ต้องมี [bun](https://bun.sh) (repo นี้ไม่ใช้ npm/yarn — ดู `bun.lock`)

```bash
bun install
bun run dev        # → http://localhost:4242
```

หน้า admin อยู่ที่ http://localhost:4242/admin (UI-only, mock data — ยังไม่มี auth)

> Dev server ถูก pin ไว้ที่ **port 4242** ใน `package.json` — สคริปต์ screenshot ก็ default port เดียวกัน ถ้าเปลี่ยน port ต้องเปลี่ยนให้ตรงกันทั้งคู่

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ทำอะไร |
|---|---|
| `bun run dev` | dev server (port 4242) |
| `bun run build` | production build |
| `bun run start` | serve production build (port 4242) |
| `bun run lint` | ESLint 9 (flat config) |
| `bun run typecheck` | `tsc --noEmit` |
| `node scripts/screenshot.mjs` | screenshot full-page + รายเซกชัน + mobile → `./screenshots/` |
| `URL=… node scripts/screenshot.mjs` | screenshot จาก URL อื่น |
| `node scripts/screen.mjs` | screenshot hero + จุดสำคัญแบบเร็ว (1440×900 @2x) |
| `bunx --bun shadcn@latest add <name>` | เพิ่ม shadcn/ui primitive → `src/components/ui/` |

ไม่มี test runner — Playwright ที่ติดตั้งไว้ใช้ขับสคริปต์ screenshot (visual QA) เท่านั้น

## ฟีเจอร์

### หน้าร้าน (`/`)

- **Hero** — retro-magazine minimal, ธีม "For the long walk"
- **Feed Calculator** — เครื่องคิดปริมาณอาหารตามน้ำหนัก/วัยของหมา
- **Product Grid** — สินค้า 8 ตัวใน 4 หมวด (kibble / wet / treats / chews) แต่ละตัวมี 3 ขนาดถุง ราคา/สต๊อกแยกตามขนาด พร้อม badge (bestseller / new / vet-formulated)
- **ตะกร้าสินค้า (Cart drawer)** — เพิ่ม/ลบ/ปรับจำนวนได้จริง, เลือกซื้อครั้งเดียวหรือ **subscription** (รอบ 4/6/8 สัปดาห์ ลดสูงสุด 12% — คิดราคาที่ runtime ใน `cart-context`), persist ลง `localStorage` (key `petto:cart:v1`)
- **Atelier** — เซกชันเล่าเรื่องครัว/แหล่งวัตถุดิบ
- **SEO ครบชุด** — JSON-LD `PetStore` + `OfferCatalog`, Open Graph / Twitter image (สร้างด้วย `next/og`), `sitemap.ts`, `robots.ts`, metadata สองภาษา th/en

### หลังบ้าน (`/admin`) — UI-only

Dashboard, สินค้า, ออเดอร์, ลูกค้า, โปรโมชัน, ตั้งค่า — 6 หน้าในธีมเดียวกับหน้าร้าน (sidebar + topbar responsive, stat cards, กราฟรายได้, ตาราง data-table พร้อม search/filter/bulk action) ข้อมูลเป็น mock ใน `src/app/admin/_data.ts` — จะเปลี่ยนเป็น Supabase ตาม roadmap

## โครงสร้างโปรเจกต์

```
petto/
├── .github/workflows/deploy.yml   # GHA → Vercel prod + version tag + GitHub Release (ทุก step inline ใน yml)
├── scripts/
│   ├── screenshot.mjs             # visual QA — full-page/section/mobile
│   └── screen.mjs                 # visual QA แบบเร็ว
├── public/
│   ├── fonts/LINESeedSans/        # LINE Seed Sans TH woff2 (จำเป็นต่อ Thai rendering)
│   └── img/products/              # ภาพสินค้า 8 ตัว (ยังเป็นภาพชุด HOUND — รอเปลี่ยน)
└── src/
    ├── app/
    │   ├── page.tsx               # หน้าร้าน — ประกอบเซกชัน + JSON-LD
    │   ├── layout.tsx             # fonts + metadata (SEO/OG)
    │   ├── products-data.ts       # แคตตาล็อกสินค้า static (source of truth ชั่วคราว)
    │   ├── admin/                 # หลังบ้าน 6 หน้า + _data.ts (mock)
    │   ├── opengraph-image.tsx    # OG image (next/og) · twitter-image / apple-icon เช่นกัน
    │   ├── sitemap.ts · robots.ts
    ├── components/
    │   ├── landing/               # 1 ไฟล์ต่อ 1 เซกชัน (named export, PascalCase)
    │   ├── admin/AdminShell.tsx   # โครง sidebar/topbar ของ admin
    │   ├── ui/                    # shadcn/ui primitives + data-table ฯลฯ
    │   └── marks/Logo.tsx
    ├── lib/
    │   ├── cart-context.tsx       # state ตะกร้า + ราคา subscription + localStorage
    │   └── utils.ts               # cn() = clsx + tailwind-merge
    └── style/globals.css          # design system ทั้งหมด (@theme inline + OKLCH)
```

## สถาปัตยกรรมและ convention

- **Next.js 16 App Router + React 19** — ไม่มี API route / DB / auth (ยัง) — หน้าเพจเป็น server component, เฉพาะ component ที่ใช้ `motion/react`, state, หรือ scroll listener เท่านั้นที่ mark `"use client"`
- **Data layer เป็น static** — `products-data.ts` คือ source of truth ของสินค้า (type `Product` เข้มงวด: bag sizes, guaranteed analysis, ingredients, rating) จุดนี้ออกแบบให้สลับเป็น Supabase ได้โดยไม่รื้อ UI
- **Path alias** `@/*` → `./src/*`
- **Animations** ใช้ package `motion` (`import { motion } from "motion/react"`) — เคารพ `prefers-reduced-motion` (จัดการไว้แล้วใน `globals.css`)
- **Icons** — `lucide-react` · **UI primitives** — shadcn/ui (config ใน `components.json`)
- **Locale** — `<html lang="th">`, copy หลักเป็นไทย (สลับอังกฤษเป็นดีเทลรอง) — แก้ copy ให้รักษาภาษาเดิมของจุดนั้น

## Design system

ทั้งหมดอยู่ใน [src/style/globals.css](src/style/globals.css) (Tailwind v4 `@theme inline` — ไม่มี `tailwind.config`)

| Token | ค่า | ใช้ทำอะไร |
|---|---|---|
| `--bone` | `oklch(0.97 0.005 80)` ≈ `#FAFAF7` | พื้นหลังหลัก (bone white) |
| `--paper` | ≈ `#FBFAF6` | พื้นผิว card/popover |
| `--carbon` | ≈ `#1A1A1A` | ตัวอักษร/primary (near-black) |
| `--stone` | ≈ `#76746E` | muted text |
| `--rust` / `--rust-dim` | ≈ `#C76B3F` / `#9D5530` | accent burnt-orange + hover |

- **Light-only โดยตั้งใจ** — "retail vibe is daylight" (ไม่มี dark theme)
- **รายละเอียดเต็ม + เหตุผลการออกแบบ**: [docs/design.md](docs/design.md)
- **ฟอนต์**: Plus Jakarta Sans คุม hierarchy ทั้งหมดด้วย weight · LINE Seed Sans TH สำหรับภาษาไทย (local woff2) · Outfit เป็น mono/label — **ไม่ใช้ italic display serif** (จงใจแหกไลน์แบรนด์ VEYRA/MOTORE/PRIM)
- Animation tokens: `--animate-fade-in-up`, `--animate-marquee`

## Deploy & Release (GHA → Vercel)

> 📖 **คู่มือฉบับละเอียด** — pipeline นี้คืออะไร ทำงานยังไงทีละขั้น และตั้งค่าใช้งานเองตั้งแต่ศูนย์ (สร้าง repo, `vercel link`, token/secrets, first run, ผูกโดเมน, rollback, troubleshooting) อยู่ที่ **[docs/DEPLOY.md](docs/DEPLOY.md)**

> ⚠️ **ห้าม deploy มือ** — ทุก deploy วิ่งผ่าน GitHub Actions (Jenkins ถูก retire ทั้ง org แล้ว ไฟล์ `Jenkinsfile` ในรีโปเป็น tombstone เฉย ๆ) และ **deploy จาก `main` เท่านั้น** ตาม branch gate `feature → dev → main`

Pipeline: [.github/workflows/deploy.yml](.github/workflows/deploy.yml) — **ทุก step เขียน inline ใน yml** (ไม่มี wrapper script) รันบน self-hosted runner (`[self-hosted, linux, arm64, uplift-deploy]`) → typecheck gate → compute version → build บน runner (bake `NEXT_PUBLIC_APP_VERSION`) → `vercel deploy --prebuilt --prod` → **push tag `vX.Y.Z` เฉพาะเมื่อ deploy สำเร็จ** → **publish GitHub Release** จาก tag อัตโนมัติ → smoke test ที่โดเมนจริง

**Version contract (upliftcontrolversion):** git tag `vX.Y.Z` คือ source of truth ของสิ่งที่ deploy — auto-bump ทุก deploy (`patch` เป็น default, เลือก `minor`/`major` ตอนสั่งรัน) เลขเวอร์ชันถูก bake เข้า bundle และโชว์ที่ footer ของเว็บ

```bash
# สั่ง deploy (ครั้งแรกต้องเป็น workflow_dispatch เสมอ)
gh workflow run deploy.yml -R uplift-technology-company-limited/petto -f bump=patch
```

### Bootstrap checklist (ยังเหลือก่อน deploy ครั้งแรกได้จริง)

- [ ] `gh repo create uplift-technology-company-limited/petto --private` + push `main`/`dev`
- [ ] `vercel link` → ได้ `.vercel/project.json`
- [ ] ตั้ง secret per-repo: `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (ส่วน `VERCEL_TOKEN` เป็น org secret อยู่แล้ว — ห้ามตั้งซ้ำ)
- [ ] รัน `workflow_dispatch` ครั้งแรกให้เขียว (tag push + footer โชว์เวอร์ชัน + HTTP 200) แล้วค่อยเปิดคอมเมนต์ `push: { branches: [main] }` ให้ auto-deploy

## Roadmap

- [x] Rebrand hound_landing → PETTO (code strings, cart key, domain)
- [x] Admin UI 6 หน้า (mock data)
- [x] CI/CD scaffold: GHA → Vercel + version tag + GitHub Release
- [ ] เปลี่ยนภาพสินค้า (ถุงยังพิมพ์ HOUND) + โลโก้/OG image เป็น Petto
- [ ] Rework copy ธีมหมา → อาหารสัตว์แปรรูป (hero, atelier, products-data)
- [ ] ต่อ **Supabase** (products, orders, auth) แทน static data
- [ ] E-commerce จริง: checkout + payment + order flow
- [ ] Deploy Vercel + ผูกโดเมน `petto.uplifttech.dev`

สถานะงานละเอียดดูที่ KB task `11-backlog/task-20260722-petto-ecommerce.md`

## License และ font licensing

- **Internal Uplift project** — © Uplift Technology Co., Ltd. · All rights reserved (ยังไม่ได้เลือกไฟล์ LICENSE อย่างเป็นทางการ)
- **LINE Seed Sans TH** ใน `public/fonts/LINESeedSans/` เป็นฟอนต์ลิขสิทธิ์ของ LINE Corporation — ใช้ภายใน org เท่านั้น ห้าม redistribute
- คำแนะนำสำหรับ Claude Code / เอเจนต์อยู่ใน [CLAUDE.md](CLAUDE.md) · design system ฉบับละเอียดอยู่ใน [docs/design.md](docs/design.md)
