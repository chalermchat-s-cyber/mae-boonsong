# Deploy & Release — GHA → Vercel (คู่มือฉบับละเอียด)

> เอกสารนี้อธิบายว่า pipeline deploy ของ petto **คืออะไร ทำงานยังไงทีละขั้น** และ
> **ถ้าจะไปตั้งค่าใช้งานเอง (repo ใหม่ / เครื่องใหม่ / org ใหม่) ต้องทำอะไรบ้าง**
> ฉบับย่ออยู่ใน [README](../README.md#deploy--release-gha--vercel)

---

## 1. ภาพรวม — มันคืออะไร

petto deploy ขึ้น **Vercel production** โดยให้ **GitHub Actions (GHA) เป็นคนรัน**
ไม่ได้ใช้ปุ่ม deploy บนเว็บ Vercel และไม่ได้ใช้ git integration อัตโนมัติของ Vercel

```
push/merge → main
      │
      ▼
GitHub Actions  (.github/workflows/deploy.yml — รันบน self-hosted runner)
      │
      ├── 1. Guard: ต้องเป็น branch main เท่านั้น (ref อื่น fail ทันที)
      ├── 2. bun install --frozen-lockfile
      ├── 3. bun run lint        ← non-gating (แดงได้ ไม่ block)
      ├── 4. bun run typecheck   ← GATE — แดงคือหยุด ไม่ deploy
      │
      ├── 5. scripts/deploy.sh deploy
      │      ├── คำนวณ version ใหม่จาก git tag ล่าสุด (vX.Y.Z + bump)
      │      ├── vercel pull   ← ดึง env/settings ของ project (production)
      │      ├── vercel build  ← build บน runner โดย bake NEXT_PUBLIC_APP_VERSION
      │      ├── vercel deploy --prebuilt --prod
      │      ├── push git tag vX.Y.Z   ← เฉพาะเมื่อ deploy สำเร็จ
      │      └── publish GitHub Release จาก tag (best-effort)
      │
      └── 6. Smoke test: curl https://petto.uplifttech.dev/ จนกว่าจะได้ HTTP 200
```

### ทำไมไม่ใช้ git integration ของ Vercel เฉยๆ?

Vercel ต่อ GitHub ให้ push-to-deploy ได้อยู่แล้ว แต่แบบนั้นจะ**ไม่ได้** 4 อย่างนี้:

| สิ่งที่ได้จากการรันผ่าน GHA | ทำไมสำคัญ |
|---|---|
| **Typecheck gate ก่อน deploy** | โค้ดพังไม่มีทางหลุดขึ้น prod — workflow แดงก่อน |
| **เลขเวอร์ชัน bake เข้า bundle** | `NEXT_PUBLIC_APP_VERSION` ถูกฝังตอน build → footer เว็บโชว์ `vX.Y.Z` ของจริง ตอบได้เสมอว่า "prod ตอนนี้คือเวอร์ชันไหน" |
| **git tag ต่อ 1 release** | tag `vX.Y.Z` คือ audit log ว่า deploy อะไรไปเมื่อไหร่ + GitHub Release อัตโนมัติ |
| **Build บน runner ของเราเอง** | ควบคุม environment/cache เองได้ ไม่กิน build minutes ของ Vercel |

> ถ้าอยากได้แค่ push-to-deploy เฉยๆ ไม่สน version/gate — ใช้ git integration
> ของ Vercel ตรงๆ ง่ายกว่า แต่ของ Uplift ใช้แพทเทิร์นนี้เป็นมาตรฐานทุก repo

### ชิ้นส่วนที่เกี่ยวข้อง

| ไฟล์ | หน้าที่ |
|---|---|
| [.github/workflows/deploy.yml](../.github/workflows/deploy.yml) | ตัว workflow — gate, เรียก deploy.sh, smoke test |
| [scripts/deploy.sh](../scripts/deploy.sh) | logic จริงทั้งหมด: version bump → vercel build/deploy → tag → Release (CI กับรันมือใช้สคริปต์เดียวกัน) |
| [next.config.ts](../next.config.ts) | รับ `NEXT_PUBLIC_APP_VERSION` (fallback = version ใน package.json ตอน dev) |
| `src/components/landing/Footer.tsx` | โชว์ `vX.Y.Z` ที่ footer เว็บ |
| [.env.example](../.env.example) | template credentials สำหรับรัน deploy จากเครื่องตัวเอง |
| `Jenkinsfile` | **tombstone** — Jenkins ถูก retire ทั้ง org (2026-07-09) อย่าไปต่อกลับ |

---

## 2. Version contract (upliftcontrolversion)

**git tag `vX.Y.Z` = source of truth ของสิ่งที่อยู่บน prod** กติกา:

- ทุก deploy จะ bump เวอร์ชันอัตโนมัติ 1 ครั้ง — default คือ `patch`
  (v1.2.3 → v1.2.4) เลือก `minor`/`major` ได้ตอนสั่งรัน workflow
- เลขใหม่คำนวณจาก tag **สูงสุด** ที่มี (`sort -V`) ไม่ใช่ `git describe`
  (describe เป็น topological อาจได้เลขย้อนหลัง)
- **tag ถูก push เฉพาะเมื่อ deploy สำเร็จ** — build พังจะไม่มี tag ค้าง
- เลขถูก bake เป็น `NEXT_PUBLIC_APP_VERSION` (ตัวเลขล้วน เช่น `1.2.4`)
  แล้ว UI เป็นคนเติม `v` เอง — อย่าใส่ `v` ซ้ำสองชั้น
- push tag แล้วสคริปต์จะ publish **GitHub Release** จาก tag ให้อัตโนมัติ
  (best-effort — พังก็ไม่ทำให้ deploy fail)

ตอน dev บนเครื่อง ไม่มี env นี้ → footer ใช้ version จาก `package.json` แทน

---

## 3. วิธีสั่ง deploy (ใช้งานประจำวัน)

**Branch gate ของ org: `feature → dev → main` แล้ว deploy จาก `main` เท่านั้น**
workflow มี guard ที่ fail ทุก ref ที่ไม่ใช่ main อยู่แล้ว

```bash
# ทางหลัก — สั่งจาก GitHub Actions (workflow_dispatch)
gh workflow run deploy.yml -R uplift-technology-company-limited/petto -f bump=patch
# bump=minor / bump=major ตามขนาดของ release

# ดูสถานะรอบล่าสุด
gh run list -R uplift-technology-company-limited/petto --workflow=deploy.yml -L 3
gh run watch -R uplift-technology-company-limited/petto
```

หลังจากรอบแรกผ่านและเปิด `push: branches: [main]` แล้ว (ดู §4.7) —
**merge เข้า main = deploy อัตโนมัติ** ไม่ต้องสั่งเอง

### Deploy จากเครื่องตัวเอง (ฉุกเฉิน/ทดสอบ)

```bash
cp .env.example .env       # แล้วกรอก 3 ค่า (ดู §4.3–4.4 ว่าเอามาจากไหน)
./scripts/deploy.sh deploy
BUMP=minor ./scripts/deploy.sh deploy
```

สคริปต์อ่าน credentials จาก (เรียงตามลำดับ, ค่าที่ set ไว้แล้วใน env ชนะเสมอ):
`$UPLIFT_ENV_FILE` → `~/.config/uplift/petto.env` → `.env.local` → `.env`

---

## 4. ตั้งค่าใช้งานเองตั้งแต่ศูนย์ (step-by-step)

ทำครั้งเดียวต่อ repo — เขียนเผื่อทั้งคนที่มาทำ petto ต่อ และคนที่จะเอาแพทเทิร์นนี้ไปใช้กับ repo อื่น

### สิ่งที่ต้องมีก่อน

- บัญชี GitHub ที่อยู่ใน org + [gh CLI](https://cli.github.com) login แล้ว (`gh auth status`)
- บัญชี Vercel ที่อยู่ใน team ของ org (หรือ team ตัวเอง)
- `bun` บนเครื่อง (ไม่ต้องลง vercel CLI — สคริปต์ใช้ `bunx vercel@latest`)

### 4.1 สร้าง GitHub repo + push

```bash
cd petto
# repo นี้ init แล้ว — ถ้าเริ่มจาก repo ใหม่: git init -b main && git add -A && git commit
gh repo create uplift-technology-company-limited/petto --private --source=. --remote=origin --push
git checkout -b dev && git push -u origin dev     # branch gate ต้องมี dev
```

> ⚠️ ก่อน push ครั้งแรก เช็คว่าไม่มี secret หลุดใน git:
> `git ls-files | grep -iE '\.env$|secret|\.pem|\.key$'` ต้องว่าง และ
> `.gitignore` ต้องมี `node_modules` `.next` `.vercel` `.env*` (repo นี้ใส่ไว้แล้ว)

### 4.2 ผูก repo กับ Vercel project (`vercel link`)

```bash
bunx vercel@latest link
# → เลือก scope (team ของ org) → "Link to existing project?" No → ตั้งชื่อ petto
cat .vercel/project.json
# {"orgId":"team_xxxx","projectId":"prj_xxxx"}
```

ได้ 2 ค่านี้มาใช้ในขั้นถัดไป (โฟลเดอร์ `.vercel/` ถูก gitignore — ไม่ commit)

### 4.3 Token — `VERCEL_TOKEN`

- **ใน org Uplift: มีเป็น org-level secret อยู่แล้ว** ทุก repo inherit อัตโนมัติ —
  **ไม่ต้องตั้งอะไรเพิ่ม และห้ามตั้งซ้ำ per-repo**
- ถ้าทำใน org/บัญชีอื่นที่ยังไม่มี: สร้าง token ที่
  <https://vercel.com/account/settings/tokens> (scope = team ที่ project อยู่, no expiration
  หรือตามนโยบาย) แล้วเก็บเป็น org secret:
  ```bash
  gh secret set VERCEL_TOKEN --org <ORG> --visibility all --body "<token>"
  # ไม่มีสิทธิ์ org secret? ตั้ง per-repo ก็ใช้ได้: gh secret set VERCEL_TOKEN -R <owner>/<repo>
  ```
- token คือกุญแจ deploy ได้ทั้ง team — เก็บใน `_secrets/` vault ตามกติกา org ห้ามอยู่ในโค้ด/chat

### 4.4 ตั้ง secrets per-repo (2 ตัว — ไม่ใช่ความลับจริงแต่ตั้งเป็น secret เพื่อความสม่ำเสมอ)

```bash
R=uplift-technology-company-limited/petto
gh secret set VERCEL_ORG_ID     -R $R --body "<orgId จาก .vercel/project.json>"
gh secret set VERCEL_PROJECT_ID -R $R --body "<projectId จาก .vercel/project.json>"
gh secret list -R $R    # ต้องเห็น 2 ตัวนี้ + VERCEL_TOKEN (Organization)
```

### 4.5 Runner

`deploy.yml` ระบุ `runs-on: [self-hosted, linux, arm64, uplift-deploy]` —
คือ runner ของ org ที่รันอยู่บน EC2 `uplift-jenkins-arm64` (ดู KB: `06-infrastructure/`)

- ใช้ใน org Uplift → ไม่ต้องทำอะไร runner มีอยู่แล้ว
- เอาไปใช้ที่อื่น / runner ล่ม → แก้บรรทัดเดียวเป็น `runs-on: ubuntu-latest`
  (GitHub-hosted, แต่ต้องลง bun เพิ่มใน workflow: `uses: oven-sh/setup-bun@v2`)

### 4.6 Deploy ครั้งแรก (ต้องเป็น manual dispatch เสมอ)

```bash
gh workflow run deploy.yml -R $R -f bump=patch
gh run watch -R $R
```

**Checklist ยืนยันว่าเขียวจริง (อย่าข้าม):**

1. tag ขึ้น remote — `git ls-remote --tags origin | grep -oE 'v[0-9.]+' | sort -V | tail -1`
2. เปิดเว็บ prod แล้ว footer โชว์เลขเวอร์ชันใหม่ตรงกับ tag
3. `curl -s -o /dev/null -w "%{http_code}" https://petto.uplifttech.dev/` → `200`
4. หน้า Releases ใน GitHub มี Release ของ tag นั้น

### 4.7 เปิด auto-deploy

รอบแรกเขียวครบแล้วค่อยแก้ `deploy.yml` — เอาคอมเมนต์ออก:

```yaml
on:
  push:
    branches: [main]     # ← เปิดบรรทัดนี้
  workflow_dispatch:
    ...
```

จากนี้ merge `dev → main` = deploy อัตโนมัติ (ยังสั่ง dispatch มือได้เสมอ เช่นตอนอยาก bump minor)

### 4.8 ผูกโดเมน `petto.uplifttech.dev`

1. Vercel → Project petto → Settings → Domains → Add `petto.uplifttech.dev`
2. เพิ่ม DNS record ใน Cloudflare (zone `uplifttech.dev`): `CNAME petto → cname.vercel-dns.com`
   (DNS proxy ปิด/เปิดตามที่ Vercel แนะนำตอน add domain)
3. รอ verify เขียวใน Vercel — smoke test ใน workflow ใช้โดเมนนี้ ถ้ายังไม่ผูก
   smoke test จะแดงแม้ deploy สำเร็จ (ดู §6)

---

## 5. Rollback

```bash
# ทางเร็ว — ให้ Vercel สลับ production กลับไป deployment ก่อนหน้า (ไม่ต้อง build ใหม่)
bunx vercel@latest rollback --token=$VERCEL_TOKEN

# ทางตาม process — revert commit บน main แล้วปล่อย pipeline deploy ตามปกติ
git revert <commit> && git push   # → ได้ tag ใหม่ (เช่น v1.2.5 ที่เนื้อโค้ดเท่า v1.2.3)
```

ห้ามลบ tag เก่า — เวอร์ชันเดินหน้าอย่างเดียว ประวัติต้องอยู่ครบ

---

## 6. Troubleshooting

| อาการ | สาเหตุ/ทางแก้ |
|---|---|
| `Deploy must run from main` | สั่งรันจาก branch อื่น — merge เข้า `main` ก่อนตาม branch gate |
| `VERCEL_TOKEN is required` | CI: org secret มองไม่เห็น (repo ใหม่ยังไม่อยู่ใน visibility ของ org secret?) · Local: ยังไม่กรอก `.env` |
| `vercel pull` ถาม project / 404 | `VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` ไม่ตรงกับ `.vercel/project.json` — ตั้ง secret ใหม่ตาม §4.4 |
| Workflow ค้าง "Waiting for a runner" | self-hosted runner offline — เช็ค EC2 `uplift-jenkins-arm64` หรือสลับชั่วคราวเป็น `ubuntu-latest` (§4.5) |
| Deploy "เขียว" แต่เว็บไม่เปลี่ยน (จบเร็วผิดปกติ) | **commit-author gate** ฝั่ง Vercel — ถ้า team เปิด allow-list ไว้ ผู้เขียน HEAD commit ที่ไม่อยู่ใน list จะกลายเป็น silent no-op เช็ค author ของ HEAD ก่อน |
| Smoke test แดงแต่ deploy สำเร็จ | โดเมนยังไม่ผูก (§4.8) หรือ DNS ยัง propagate ไม่เสร็จ — เช็ค URL `*.vercel.app` ของ deployment ตรงๆ ก่อน |
| Footer ไม่โชว์เวอร์ชันใหม่ | build ไม่ได้รันผ่าน deploy.sh (env ไม่ถูก bake) — ห้าม deploy ด้วย `vercel deploy` ตรงๆ ต้องผ่านสคริปต์เสมอ |
| tag ไม่ถูก push | job ขาด `permissions: contents: write` (ใน deploy.yml มีแล้ว — อย่าลบ) |
| อยากได้เลขสวยๆ ไม่ใช่ patch | สั่ง dispatch พร้อม `-f bump=minor` หรือ `major` — อย่าแก้ tag มือ |

### กติกาที่ห้ามละเมิด

- **ห้าม deploy มือด้วย `vercel deploy` / ปุ่มบนเว็บ Vercel** — ทุก release ต้องผ่าน
  pipeline (ยกเว้น `./scripts/deploy.sh` จากเครื่องซึ่งเป็น flow เดียวกัน และต้องอยู่บน `main`)
- **ห้าม deploy จาก feature branch** — tag ตัดบน HEAD จะไปแปะผิด commit
- **ห้าม commit `.env` / token** — `.env` มีไว้สำหรับเครื่อง local เท่านั้น
  (บน CI ไฟล์นี้ไม่มีอยู่จริง — checkout เป็น clone สดเสมอ credentials มาจาก GitHub secrets)
