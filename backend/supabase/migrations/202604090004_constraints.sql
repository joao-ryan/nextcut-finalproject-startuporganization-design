-- constraints / idempotency / conflict helpers

-- prevent duplicate active reservation per shop (only one active at a time)
create unique index if not exists uq_reservations_one_active_per_shop
  on public.reservations(shop_id)
  where is_active = true;

-- basic schedule conflict guard for appointments (same shop/barber/date/time not canceled)
create unique index if not exists uq_appointments_slot
  on public.appointments(shop_id, barber_id, date_label, time_label)
  where status <> 'canceled' and barber_id is not null;

-- idempotency for bookings (client-provided key)
create table if not exists public.idempotency_keys (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  key text not null,
  response_status integer not null,
  response_body jsonb not null,
  created_at timestamptz not null default now(),
  unique (shop_id, user_id, endpoint, key)
);

alter table public.idempotency_keys enable row level security;
drop policy if exists idempotency_rw on public.idempotency_keys;
create policy idempotency_rw on public.idempotency_keys for all
using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));
