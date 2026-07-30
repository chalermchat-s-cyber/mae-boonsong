-- [SUPERSEDED 2026-07-29 — kept only so local migration history matches the
-- remote supabase_migrations ledger; the tables this created are moved out of
-- `public` by 20260729143114_park_legacy_petto_core.sql and the schema is now
-- owned by Prisma (prisma/schema/migrations). Do not extend this file.]
--
-- petto core schema — mirrors the in-memory AdminStore shapes 1:1 so the API
-- routes can swap `store()` for supabase-js queries without changing payloads.
-- Access model: the Next.js server routes use the service_role key; RLS is
-- enabled everywhere with NO anon/authenticated policies (deny-by-default).

-- ── taxonomy ──
create table public.categories (
  id text primary key,
  label text not null,
  th text not null
);

create table public.life_stages (
  id text primary key,
  th text not null
);

-- ── catalogue ──
create table public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  name_en text not null,
  brand text not null default 'PETTO',
  category text not null references public.categories (id),
  life_stage text not null references public.life_stages (id),
  protein text not null default '',
  price_per_kg integer not null default 0,
  rating numeric(2, 1) not null default 0,
  rating_count integer not null default 0,
  image text not null default '',
  ingredients text[] not null default '{}',
  guaranteed_analysis jsonb not null default '[]',
  description text not null default '',
  badge text check (badge in ('bestseller', 'new', 'vet-formulated')),
  storefront_options jsonb,
  created_at timestamptz not null default now()
);

create table public.product_variants (
  product_id text not null references public.products (id) on delete cascade,
  id text not null,
  name text not null,
  detail text,
  price integer not null,
  opening_stock integer not null default 0,
  position integer not null default 0,
  primary key (product_id, id)
);

-- ── people ──
create table public.customers (
  id text primary key,
  name text not null,
  email text not null,
  orders integer not null default 0,
  spent integer not null default 0,
  subscriber boolean not null default false,
  joined text not null default '',
  provider text not null default 'email'
    check (provider in ('google', 'facebook', 'line', 'email')),
  last_login text not null default '',
  last_device text not null default ''
);

create table public.admin_users (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null check (role in ('owner', 'admin', 'staff', 'customer')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  provider text not null default 'email'
    check (provider in ('google', 'facebook', 'line', 'email')),
  last_login text not null default '',
  last_device text not null default '',
  joined text not null default ''
);

-- ── commerce ──
create table public.promos (
  code text primary key,
  type text not null,
  scope text not null,
  used integer not null default 0,
  "limit" text not null default 'ไม่จำกัด',
  active boolean not null default true
);

create table public.orders (
  id text primary key,
  customer text not null,
  date text not null,
  items integer not null default 0,
  subtotal integer not null default 0,
  discount integer not null default 0,
  promo_code text,
  shipping integer not null default 0,
  total integer not null default 0,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
  subscription boolean not null default false,
  payment_method text check (payment_method in ('bank', 'promptpay')),
  slip_url text,
  delivery jsonb,
  created_at timestamptz not null default now()
);

create table public.order_lines (
  order_id text not null references public.orders (id) on delete cascade,
  position integer not null,
  name text not null,
  qty integer not null,
  image text not null default '',
  primary key (order_id, position)
);

create table public.order_status_log (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders (id) on delete cascade,
  status text not null
    check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')),
  at timestamptz not null default now(),
  "by" text not null,
  note text
);
create index order_status_log_order_idx on public.order_status_log (order_id, at);

-- ── stock ledger ──
create table public.stock_movements (
  id text primary key,
  key text not null,
  type text not null check (type in ('in', 'out', 'count')),
  qty integer not null,
  note text not null default '',
  "by" text not null default '',
  at timestamptz not null default now()
);
create index stock_movements_key_idx on public.stock_movements (key, at desc);

-- ── media library ──
create table public.media (
  id text primary key,
  name text not null,
  url text not null,
  type text not null,
  size bigint not null default 0,
  source text not null check (source in ('catalog', 'upload')),
  "by" text not null default '',
  uploaded_at text not null default ''
);

-- ── settings ──
create table public.settings (
  key text primary key,
  value jsonb not null
);

-- ── RLS: deny-by-default everywhere ──
alter table public.categories enable row level security;
alter table public.life_stages enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.admin_users enable row level security;
alter table public.promos enable row level security;
alter table public.orders enable row level security;
alter table public.order_lines enable row level security;
alter table public.order_status_log enable row level security;
alter table public.stock_movements enable row level security;
alter table public.media enable row level security;
alter table public.settings enable row level security;
