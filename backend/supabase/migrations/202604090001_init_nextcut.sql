-- NextCut initial schema (multi-tenant SaaS)
create extension if not exists pgcrypto;

do $$ begin
  create type public.member_role as enum ('superadmin','owner','admin','barber','client');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.payment_method as enum ('pix','credit_card','club_vip','pay_at_shop');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.tx_status as enum ('paid','pending','refunded');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.appointment_status as enum ('waiting','scheduled','canceled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.reservation_stage as enum ('reservado','aguardo','processo','finalizado');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.attendance_status as enum ('presente','em_andamento','agendado','falta','cancelado');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.barber_status as enum ('available','busy','off');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.discount_type as enum ('fixed','percent');
exception when duplicate_object then null; end $$;

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null default '',
  address text not null default '',
  city_state text not null default '',
  phone text not null default '',
  open_hours_label text not null default '',
  rating numeric(3,2) not null default 0,
  review_count integer not null default 0,
  lat double precision not null default -3.7351,
  lng double precision not null default -38.5015,
  hero_image_src text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shop_memberships (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  unique (shop_id, user_id)
);
create index if not exists idx_shop_memberships_user on public.shop_memberships(user_id);
create index if not exists idx_shop_memberships_shop on public.shop_memberships(shop_id);

create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  short_name text not null,
  shop_name text not null,
  specialty text not null default '',
  category text not null default 'cortes',
  neighborhood text not null default '',
  address text not null default '',
  lat double precision not null default 0,
  lng double precision not null default 0,
  rating numeric(3,2) not null default 5.0,
  review_count integer not null default 0,
  attendance_rate integer not null default 100,
  starting_price integer not null default 0,
  next_available_slot text not null default '',
  avatar_src text not null default '',
  avatar_bg text not null default '#DCE8FA',
  bio text not null default '',
  experience_years integer not null default 0,
  working_hours_label text not null default '',
  instagram_handle text,
  tags jsonb not null default '[]'::jsonb,
  available_now boolean not null default true,
  commission_percent integer not null default 50 check (commission_percent between 0 and 100),
  status public.barber_status not null default 'available',
  completed_cuts_month integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_barbers_shop on public.barbers(shop_id);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  short_name text not null,
  description text not null default '',
  category text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  standard_price integer not null check (standard_price >= 0),
  vip_price integer not null check (vip_price >= 0),
  popular boolean not null default false,
  image_src text not null default '',
  active boolean not null default true,
  booking_category text not null default 'cortes',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_services_shop on public.services(shop_id);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  code text not null,
  type public.discount_type not null,
  value integer not null check (value > 0),
  label text not null default '',
  active boolean not null default true,
  usage_count integer not null default 0,
  expires_at_label text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, code)
);
create index if not exists idx_coupons_shop on public.coupons(shop_id);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  auth_user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null default '',
  phone text not null default '',
  neighborhood text not null default '',
  member_level text not null default 'silver',
  points integer not null default 0,
  total_visits integer not null default 0,
  no_show_count integer not null default 0,
  total_spent integer not null default 0,
  last_visit_label text not null default '',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_clients_shop on public.clients(shop_id);
create index if not exists idx_clients_shop_email on public.clients(shop_id, lower(email));
