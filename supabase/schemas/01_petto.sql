create type public.app_role as enum ('customer', 'staff', 'admin', 'superadmin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  phone text,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id text primary key,
  data jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_data_object check (jsonb_typeof(data) = 'object')
);

create table public.orders (
  id bigint generated always as identity primary key,
  order_number text generated always as ('PT-' || lpad(id::text, 6, '0')) stored unique,
  customer_id uuid not null references public.profiles (id),
  status text not null default 'pending',
  currency text not null default 'THB',
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  shipping integer not null default 0 check (shipping >= 0),
  total integer not null check (total >= 0),
  delivery jsonb not null,
  payment jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id text not null references public.products (id),
  variant_id text not null,
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  subscription_interval integer,
  snapshot jsonb not null default '{}'::jsonb
);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  product_id text not null references public.products (id),
  variant_id text not null,
  quantity integer not null check (quantity <> 0),
  movement_type text not null check (movement_type in ('in', 'out', 'count')),
  note text not null default '',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.promotions (
  code text primary key,
  data jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    (select auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin', 'superadmin'),
    false
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.promotions enable row level security;
alter table public.store_settings enable row level security;

create policy "profiles read own" on public.profiles for select to authenticated
  using ((select auth.uid()) = id or public.is_staff());
create policy "catalog is public" on public.products for select to anon, authenticated
  using (active or public.is_staff());
create policy "staff manage products" on public.products for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "customers read orders" on public.orders for select to authenticated
  using ((select auth.uid()) = customer_id or public.is_staff());
create policy "customers create orders" on public.orders for insert to authenticated
  with check ((select auth.uid()) = customer_id);
create policy "staff update orders" on public.orders for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "customers read order items" on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders
    where orders.id = order_items.order_id
      and (orders.customer_id = (select auth.uid()) or public.is_staff())
  ));
create policy "staff manage order items" on public.order_items for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff manage stock" on public.stock_movements for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "public active promotions" on public.promotions for select to anon, authenticated
  using (active);
create policy "staff manage promotions" on public.promotions for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "public read settings" on public.store_settings for select to anon, authenticated
  using (key in ('storefront', 'payment_public'));
create policy "staff manage settings" on public.store_settings for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

grant usage on schema public to anon, authenticated;
grant select on public.products, public.promotions, public.store_settings to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_staff() to anon, authenticated;
