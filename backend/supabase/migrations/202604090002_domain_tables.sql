-- Remaining domain tables

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  barber_id uuid references public.barbers(id) on delete set null,
  title text not null,
  client_name text not null default '',
  address text not null default '',
  services_label text not null default '',
  date_label text not null default '',
  time_label text not null default '',
  status public.appointment_status not null default 'scheduled',
  reminder_enabled boolean not null default true,
  image_src text not null default '',
  specialist_name text not null default '',
  category text not null default 'cortes',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_appointments_shop on public.appointments(shop_id);
create index if not exists idx_appointments_shop_date on public.appointments(shop_id, date_label, time_label);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  barber_id uuid references public.barbers(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  shop_name text not null default '',
  title text not null default '',
  address text not null default '',
  lat double precision not null default 0,
  lng double precision not null default 0,
  rating numeric(3,2) not null default 5.0,
  review_count integer not null default 0,
  date_time_label text not null default '',
  duration_minutes integer not null default 0,
  stage public.reservation_stage not null default 'reservado',
  attendance public.attendance_status not null default 'agendado',
  discount integer not null default 0,
  total integer not null default 0,
  payment_method text not null default '',
  specialist_name text not null default '',
  specialist_role text not null default '',
  specialist_avatar_src text not null default '',
  image_src text not null default '',
  review_rating numeric(2,1),
  review_tags jsonb,
  review_comment text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_reservations_shop on public.reservations(shop_id);
create index if not exists idx_reservations_active on public.reservations(shop_id, is_active) where is_active = true;

create table if not exists public.reservation_services (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  service_id uuid,
  name text not null,
  description text not null default '',
  price integer not null default 0,
  image_src text not null default '',
  sort_order integer not null default 0
);
create index if not exists idx_reservation_services_res on public.reservation_services(reservation_id);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  reservation_id uuid references public.reservations(id) on delete set null,
  client_name text not null,
  barber_name text not null,
  service_summary text not null default '',
  method public.payment_method not null,
  gross_amount integer not null default 0,
  discount_amount integer not null default 0,
  net_amount integer not null default 0,
  commission_amount integer not null default 0,
  status public.tx_status not null default 'pending',
  date_label text not null default '',
  weekday_index integer not null default 0 check (weekday_index between 0 and 6),
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, idempotency_key)
);
create index if not exists idx_transactions_shop on public.transactions(shop_id);

create table if not exists public.blocked_time_slots (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  time_label text not null,
  created_at timestamptz not null default now(),
  unique (shop_id, time_label)
);
create index if not exists idx_blocked_slots_shop on public.blocked_time_slots(shop_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  time_label text not null default 'Agora',
  read boolean not null default false,
  target_tab text not null default 'appointments',
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_shop on public.notifications(shop_id);

create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  barber_id uuid references public.barbers(id) on delete set null,
  participant_name text not null,
  shop_name text not null default '',
  role_label text not null default '',
  avatar_src text not null default '',
  online boolean not null default false,
  unread_count integer not null default 0,
  booking_context_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_chat_threads_shop on public.chat_threads(shop_id);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  sender text not null check (sender in ('shop','user')),
  text text not null,
  time_label text not null default 'Agora',
  created_at timestamptz not null default now()
);
create index if not exists idx_chat_messages_thread on public.chat_messages(thread_id);

create table if not exists public.loyalty_ledger (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  reservation_id uuid references public.reservations(id) on delete set null,
  points_delta integer not null,
  reason text not null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (shop_id, idempotency_key)
);
create index if not exists idx_loyalty_client on public.loyalty_ledger(shop_id, client_id);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  payload jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_shop on public.audit_log(shop_id);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

do $$ begin
  create trigger trg_shops_updated before update on public.shops for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_barbers_updated before update on public.barbers for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_services_updated before update on public.services for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_coupons_updated before update on public.coupons for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_clients_updated before update on public.clients for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_appointments_updated before update on public.appointments for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_reservations_updated before update on public.reservations for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_transactions_updated before update on public.transactions for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_threads_updated before update on public.chat_threads for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
