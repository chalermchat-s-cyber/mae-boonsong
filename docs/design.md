# PETTO — Design System & Design Rationale

เอกสารนี้อธิบาย "ทำไมหน้าตาเป็นแบบนี้" และ "ต้องทำตามกติกาอะไรเมื่อเพิ่มของใหม่" — source of truth ของค่าจริงทั้งหมดคือ [`src/style/globals.css`](../src/style/globals.css) (Tailwind v4 `@theme inline` — repo นี้**ไม่มี** `tailwind.config`) เอกสารนี้เป็นคำอธิบายประกอบ ถ้าค่าในโค้ดกับเอกสารขัดกัน ให้เชื่อโค้ดแล้วมาแก้เอกสาร

## 1. คอนเซปต์: "Retro pet-magazine minimal"

PETTO วางตัวเป็น **dog-food atelier ที่ทองหล่อ** — ร้านเล็ก ทำมือ ขายของดีไม่กี่อย่าง ภาษาภาพจึงยืมมาจากนิตยสารสัตว์เลี้ยงยุคเก่า + ป้ายร้าน specialty:

- **กระดาษ ไม่ใช่จอ** — พื้นหลังสี bone/paper (ขาวอมกระดูก) ตัวอักษร carbon (ดำอมเทา) เส้นแบ่งบาง ๆ แทนเงาหนา ๆ ทั้งเว็บแทบไม่มี drop shadow (ยกเว้นชุด `shadow-soft` ฝั่ง admin)
- **Light-only โดยตั้งใจ** — `color-scheme: light` ล็อกไว้ที่ `html` เหตุผลในโค้ดเขียนไว้ตรง ๆ ว่า *"retail vibe is daylight"* ร้านขายของควรสว่างเสมอ → **ห้ามเพิ่ม dark mode** โดยไม่ตัดสินใจระดับแบรนด์ก่อน (มี `@custom-variant dark` ค้างจาก template แต่ไม่มี `.dark` palette — อย่าไปใช้)
- **เหลี่ยม ไม่มน** — `--radius: 0.25rem` (แทบเป็นเหลี่ยมคม) ให้ฟีลฉลาก/ตรายาง ไม่ใช่ app-y pill
- **จงใจแหกไลน์แบรนด์พี่น้อง** — โปรเจกต์ตระกูลเดียวกัน (VEYRA / MOTORE / PRIM) ใช้ italic display serif เป็นลายเซ็น PETTO **ไม่ใช้ italic serif เลย** — hierarchy ทั้งหมดขับด้วย "น้ำหนักฟอนต์" ของ Plus Jakarta Sans ตัวเดียว (ดู §3)

## 2. สี — OKLCH ทั้งระบบ

นิยามเป็น CSS variable ใน `:root` แล้ว map เข้า Tailwind ผ่าน `@theme inline` → ใช้ในโค้ดเป็น utility ปกติ (`bg-bone`, `text-carbon`, `text-rust`, `bg-paper`, …)

### 2.1 Brand palette (ของจริงมีแค่ 6 ตัว)

| Token | ค่า OKLCH | ≈ hex | บทบาท |
|---|---|---|---|
| `--bone` | `oklch(0.97 0.005 80)` | `#FAFAF7` | พื้นหลังหน้าเพจ (ขาวกระดูก อุ่นนิด ๆ hue 80) |
| `--paper` | `oklch(0.99 0.005 85)` | `#FBFAF6` | พื้นผิวยกระดับ — card, popover, เซกชันสลับ |
| `--carbon` | `oklch(0.18 0.005 60)` | `#1A1A1A` | ตัวอักษรหลัก + primary action (near-black) |
| `--stone` | `oklch(0.55 0.008 60)` | `#76746E` | ข้อความรอง (muted) |
| `--rust` | `oklch(0.62 0.13 50)` | `#C76B3F` | **accent เดียวของแบรนด์** — burnt orange |
| `--rust-dim` | `oklch(0.50 0.12 48)` | `#9D5530` | hover state ของ rust |

กติกาสำคัญ: **rust คือ accent เดียว** ใช้แบบ "หยดสี" — eyebrow label, คำเน้นใน heading (`<span className="text-rust">`), ring/focus, ราคาหรือ badge สำคัญ ถ้าหน้าไหน rust เกิน ~10% ของพื้นที่ แปลว่าใช้เยอะไป

### 2.2 Semantic mapping (สำหรับ shadcn/ui)

Semantic token ทุกตัวชี้กลับเข้า palette ข้างบน: `--background→bone`, `--card/--popover→paper`, `--primary→carbon` (foreground เป็น bone — ปุ่มหลักคือ "ดำหมึก" ไม่ใช่สีแบรนด์), `--accent/--ring→rust`, `--muted-foreground→stone` ส่วน status มีของตัวเอง: `--destructive` (แดง `0.55 0.20 25`), `--success` (เขียว `0.55 0.12 145`), `--warning` (เหลือง `0.75 0.14 80`) — ใช้ฝั่ง admin (StatusPill ฯลฯ) เป็นหลัก

- เส้นขอบ: `--border ≈ oklch(0.88)` — ในงาน landing นิยมใช้ opacity ของ carbon แทน (`border-carbon/10`, `/15`) ให้เส้น "จาง" ตามพื้น
- Selection สีตัว rust โปร่ง 28% (`::selection`)
- **ทำไม OKLCH**: ไล่ lightness ได้ตรงตามสายตา (perceptual) — เวลาเพิ่มเฉดใหม่ให้คุม hue 50–85 + chroma ต่ำ (≤0.01 สำหรับ neutral) แล้วขยับเฉพาะ L จะได้เฉดที่เข้าเซ็ตเสมอ เลือกค่าที่ https://oklch.com

## 3. Typography — 3 ฟอนต์ 3 หน้าที่ ห้ามสลับบทบาท

โหลดใน [`src/app/layout.tsx`](../src/app/layout.tsx) แล้ว expose เป็น variable → wire ใน `@theme`:

| Stack | ฟอนต์ | หน้าที่ |
|---|---|---|
| `--font-sans` (default `font-sans`) | **Plus Jakarta Sans** (นำ) + LINE Seed fallback | ทุกอย่างที่เป็นอังกฤษ: heading, UI, ตัวเลข |
| `--font-thai` (class `.font-thai`) | **LINE Seed Sans TH** (local woff2, 5 น้ำหนัก 100–900) | เนื้อความภาษาไทย — พารากราฟไทยควรใส่ `font-thai` เสมอเพื่อ metric ไทยที่ถูกต้อง |
| `--font-mono` | **Outfit** (ไม่ใช่ mono จริง แต่ทำหน้าที่ "label face") | eyebrow, ป้ายกำกับ, ราคา, micro-copy ตัวพิมพ์ใหญ่ |

> ⚠️ woff2 ใน `public/fonts/LINESeedSans/` หายไม่ได้ — ไทยจะ fallback เป็นฟอนต์ระบบทันที และไลเซนส์เป็นของ LINE Corporation (ใช้ภายใน org เท่านั้น)

### 3.1 Hierarchy ขับด้วย weight + tracking ไม่ใช่ font-family

- `body` จูนไว้แล้ว: `letter-spacing: -0.012em` + `font-feature-settings: "ss01","cv11"` (alternate glyphs ของ Jakarta)
- **`.display`** — heading ทุกระดับ: weight 700, `letter-spacing: -0.04em`, `line-height: 0.92` (แน่นแบบพาดหัวนิตยสาร) ขนาดใช้ `clamp()` เสมอ เช่น hero `text-[clamp(3.5rem,10vw,9rem)]`, section `text-[clamp(2.25rem,5vw,4rem)]`
- **`.label`** — eyebrow มาตรฐาน: Outfit 11–12px, `tracking 0.32–0.4em`, uppercase, **สี rust ตายตัว**
- **`.eyebrow`** — เหมือน `.label` แต่ไม่กำหนดสี (ผู้เรียกเลือกสีเอง — ใช้บนพื้นเข้ม เช่น footer)
- ตัวเลข (ราคา/สต๊อก/ตาราง) ใส่ `tabular-nums` เสมอกันเลขเต้น

### 3.2 สูตรเปิดเซกชัน (ใช้ซ้ำทุกเซกชัน)

```tsx
<p className="label mb-5">Section name · ชื่อไทย</p>
<h2 className="display text-[clamp(2.25rem,5vw,4rem)] text-carbon">
  Two lines,<br /><span className="text-rust">accent phrase,</span>…
</h2>
<p className="font-thai mt-… text-carbon/70 leading-relaxed max-w-md">เนื้อความไทย…</p>
```

คือ: eyebrow (อังกฤษ · ไทย) → display heading อังกฤษที่มีวรรค rust หนึ่งช่วง → เนื้อความไทยจำกัดความกว้าง เพิ่มเซกชันใหม่ให้เดินสูตรนี้ก่อน แล้วค่อยแหกอย่างตั้งใจ

## 4. Layout

- **กรอบเพจ**: `max-w-[1400px] mx-auto` + `px-6` (mobile) / `md:px-10`–`px-16` (desktop)
- **กริด**: `grid-cols-12` เป็นฐานของเซกชันใหญ่ — hero แบ่ง 7/5 (copy ซ้าย / ภาพขวา `items-end`), atelier แบ่ง 5/7 สลับข้าง — ความไม่สมมาตรนี้คือกลิ่นนิตยสาร อย่าจัด 6/6 กลาง ๆ
- **จังหวะแนวตั้ง**: เซกชัน `py-24 md:py-32` (hero พิเศษ `pt-32 md:pt-44`) คั่นเซกชันด้วย `border-t border-carbon/10` หรือ `.rust-rule` (เส้น 1px ไล่เฉด rust จางหัวท้าย) — ไม่ใช้พื้นที่สีตัดกันแรง ๆ
- **ภาพสินค้า**: `aspect-square` บนพื้น `bg-paper` + เส้นขอบ ไม่มีเงา badge ปักมุมด้วย mono uppercase ตัวจิ๋ว (10px, tracking 0.25em)
- html ตั้ง `overflow-y: scroll` + `scrollbar-gutter: stable` กัน layout เด้งตอน scrollbar โผล่ และ `overscroll-behavior-x: none`

## 5. Utility classes เฉพาะโปรเจกต์

| Class | ทำอะไร | ใช้ที่ไหน |
|---|---|---|
| `.glass-bone` | bone โปร่ง 78% + `blur(20px) saturate(140%)` + ขอบดำ 6% | navbar แบบ fixed เท่านั้น — glass เดียวของเว็บ |
| `.rust-rule` | เส้นคั่น 1px ไล่เฉด rust (โปร่งหัวท้าย) | คั่นเซกชัน/บล็อกเนื้อหา |
| `.btn-tactile` | กดแล้วยุบ `translateY(1px) scale(0.985)` ด้วย ease `cubic-bezier(0.16,1,0.3,1)` | ปุ่ม/ตัวเลือกทุกตัวที่กดได้ |
| `.marquee-mask` | mask จางซ้าย-ขวา 6% | แถบ marquee |
| `.scrollbar-hide` | ซ่อน scrollbar ทุก browser | แถวเลื่อนแนวนอน |
| `touch-target` (@utility) | ขยาย tap area เป็น ≥44px เฉพาะ `pointer: coarse` โดยไม่ขยาย visual | ปุ่มเล็กในตาราง admin |
| `shadow-soft` (@utility) | เงา 3 ชั้นโปร่ง 3–6% — เงา "กระดาษวางบนโต๊ะ" | card/dropdown ฝั่ง admin |
| `shadow-float-left` (@utility) | เงาลอยฝั่งซ้ายของคอลัมน์ action ที่ปักขวา | DataTable ตอนตารางกว้างเกินกรอบ |

**ปุ่มมาตรฐาน (CTA)**: พื้น `bg-carbon` ตัว `text-bone` + mono 11px uppercase `tracking-[0.3em]` → hover เปลี่ยนเป็น `bg-rust` (ไม่ใช่จางลง — เปลี่ยนสีเลย) + `btn-tactile`

## 6. Motion

- Token กลาง 2 ตัว: `--animate-fade-in-up` (1s, `cubic-bezier(0.16,1,0.3,1)` — ease-out-expo-ish ลอยขึ้น 20px) และ `--animate-marquee` (linear infinite, คุมความเร็วผ่าน `--duration`)
- Interaction ทั่วไปใช้ CSS transition สั้น (~0.18s) ไม่ใช่ JS — `motion/react` สงวนไว้สำหรับ orchestration ที่ CSS ทำไม่ได้ (component ที่ใช้ต้อง `"use client"`)
- **`prefers-reduced-motion` จัดการแล้วระดับ global** (บังคับ duration ~0ms ทุก animation/transition) — เขียนอนิเมชันใหม่ไม่ต้องแตะเรื่องนี้ซ้ำ แต่ห้ามทำ motion ที่ "จำเป็นต่อการอ่านเนื้อหา"

## 7. ฝั่ง Admin (`/admin`)

ธีมเดียวกับหน้าร้านทุกประการ (bone/carbon/rust, ฟอนต์ชุดเดิม) ต่างที่ "ความหนาแน่น":

- โครงอยู่ใน [`AdminShell`](../src/components/admin/AdminShell.tsx) — sidebar (nav สองภาษา ไทยนำ/อังกฤษกำกับ + icon lucide) + topbar, responsive ยุบเป็น drawer บนจอเล็ก มี `PageHead` (หัวหน้าเพจ) และ `StatusPill` (สถานะด้วย `--success/--warning/--destructive`)
- ตาราง: ชุด `data-table` ใน `src/components/ui/` (port มาจาก fwms) — search/filter/bulk action, action column ปักขวาด้วย `shadow-float-left`, tap target ขยายด้วย `touch-target`
- เงาใช้ได้ (แค่ `shadow-soft`) เพราะ UI หนาแน่นต้องการ depth มากกว่าหน้าร้าน
- ข้อมูลทั้งหมด mock ใน `src/app/admin/_data.ts` — ห้ามฝัง business logic ไว้ใน component ระหว่างรอ Supabase

## 8. ภาษาและ copy

- **ไทยนำ อังกฤษเป็นเครื่องประดับ**: เนื้อความ/ประโยคขาย = ไทย (`font-thai`) ส่วน display heading, eyebrow, ป้าย mono = อังกฤษ — การสลับนี้คือ texture ของแบรนด์ ไม่ใช่ความไม่สม่ำเสมอ
- ป้าย mono ทุกตัว uppercase + tracking กว้าง สั้นแบบโทรเลข ("Shop the eight", "Bangkok · 1–2 days", "Cut-off · 18.00")
- ตัวคั่นใช้ middle dot ` · ` ตลอดทั้งเว็บ (ไม่ใช้ `|` หรือ `-`)
- โทนเสียงไทย: คุยตรง อบอุ่น เหมือนเจ้าของร้านคุยกับลูกค้าประจำ ไม่ใช้ภาษาโฆษณาแข็ง ๆ

## 9. Do / Don't สรุปสั้น

| ✅ Do | ❌ Don't |
|---|---|
| เพิ่มสีใหม่เป็น OKLCH token ใน `:root` + `@theme` แล้วใช้ผ่าน utility | hardcode hex/สีสดใน component |
| ใช้ `.label` / `.display` / `.font-thai` ตามสูตร §3 | สร้าง heading style ใหม่เอง หรือใช้ italic serif |
| เส้นขอบจาง (`carbon/10–15`) + `rust-rule` คั่นเซกชัน | เงาหนา / gradient พื้นหลัง / glass เพิ่ม (glass มีที่ navbar ที่เดียว) |
| rust เป็นหยดสีเน้นจุดสำคัญ | ปุ่ม/พื้นที่ใหญ่เป็น rust ทั้งแผง, เพิ่ม accent สีที่สอง |
| `btn-tactile` + hover เปลี่ยนสีเต็ม บนของที่กดได้ | hover แบบ opacity จาง ๆ บน CTA หลัก |
| `tabular-nums` กับตัวเลขทุกที่ | ปล่อยราคา/ตารางเลขเต้น |
| shadcn primitive ใหม่ → ปรับให้กิน semantic token เดิม | ปล่อย style default ของ shadcn (radius/สี) ไว้ |
| แก้ค่า design → แก้ `globals.css` แล้วอัปเดตไฟล์นี้ | แก้เอกสารโดยไม่แก้โค้ด (หรือกลับกัน) |

## 10. QA สายตา

ไม่มี test runner — ใช้ screenshot ตรวจด้วยตา: `node scripts/screenshot.mjs` (full-page + รายเซกชัน + mobile → `./screenshots/`) หรือ `node scripts/screen.mjs` (เร็ว, 1440×900 @2x) รันหลังแก้ layout/สี/ฟอนต์ทุกครั้งก่อน commit งาน visual
