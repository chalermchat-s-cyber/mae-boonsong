-- Park the short-lived hand-made "petto_core" tables (2026-07-29, one session)
-- out of `public` so the repo's real Prisma migrations can own that schema.
-- Non-destructive on purpose: tables move to `legacy_petto_core` intact —
-- drop that schema manually once the Prisma-managed DB is verified.

create schema if not exists legacy_petto_core;

alter table if exists public.order_status_log set schema legacy_petto_core;
alter table if exists public.order_lines set schema legacy_petto_core;
alter table if exists public.orders set schema legacy_petto_core;
alter table if exists public.stock_movements set schema legacy_petto_core;
alter table if exists public.product_variants set schema legacy_petto_core;
alter table if exists public.products set schema legacy_petto_core;
alter table if exists public.media set schema legacy_petto_core;
alter table if exists public.promos set schema legacy_petto_core;
alter table if exists public.customers set schema legacy_petto_core;
alter table if exists public.admin_users set schema legacy_petto_core;
alter table if exists public.settings set schema legacy_petto_core;
alter table if exists public.categories set schema legacy_petto_core;
alter table if exists public.life_stages set schema legacy_petto_core;
