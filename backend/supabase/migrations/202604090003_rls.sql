-- RLS and policies (corrected)

alter table public.shops enable row level security;
alter table public.profiles enable row level security;
alter table public.shop_memberships enable row level security;
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.coupons enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_services enable row level security;
alter table public.transactions enable row level security;
alter table public.blocked_time_slots enable row level security;
alter table public.notifications enable row level security;
alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.loyalty_ledger enable row level security;
alter table public.audit_log enable row level security;

create or replace function public.is_shop_member(p_shop_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.shop_memberships m
    where m.shop_id = p_shop_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.has_shop_role(p_shop_id uuid, p_roles public.member_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.shop_memberships m
    where m.shop_id = p_shop_id and m.user_id = auth.uid() and m.role = any(p_roles)
  );
$$;

-- profiles
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select using (id = auth.uid() or exists (select 1 from public.shop_memberships m1 join public.shop_memberships m2 on m1.shop_id=m2.shop_id where m1.user_id = auth.uid() and m2.user_id = profiles.id));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert with check (id = auth.uid());

-- memberships
drop policy if exists memberships_select on public.shop_memberships;
create policy memberships_select on public.shop_memberships for select
using (user_id = auth.uid() or public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));

-- shops
drop policy if exists shops_select_member on public.shops;
create policy shops_select_member on public.shops for select using (public.is_shop_member(id));
drop policy if exists shops_update_admin on public.shops;
create policy shops_update_admin on public.shops for update using (public.has_shop_role(id, array['owner','admin','superadmin']::public.member_role[]));
drop policy if exists shops_insert_auth on public.shops;
create policy shops_insert_auth on public.shops for insert with check (auth.uid() is not null);

-- Read for members, write for staff (admin/owner/barber where noted)
drop policy if exists barbers_select on public.barbers;
create policy barbers_select on public.barbers for select using (public.is_shop_member(shop_id));
drop policy if exists barbers_write on public.barbers;
create policy barbers_write on public.barbers for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));

drop policy if exists services_select on public.services;
create policy services_select on public.services for select using (public.is_shop_member(shop_id));
drop policy if exists services_write on public.services;
create policy services_write on public.services for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));

drop policy if exists coupons_select on public.coupons;
create policy coupons_select on public.coupons for select using (public.is_shop_member(shop_id));
drop policy if exists coupons_write on public.coupons;
create policy coupons_write on public.coupons for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));

drop policy if exists clients_select on public.clients;
create policy clients_select on public.clients for select using (public.is_shop_member(shop_id));
drop policy if exists clients_write on public.clients;
create policy clients_write on public.clients for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin','barber']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin','barber']::public.member_role[]));

drop policy if exists appointments_select on public.appointments;
create policy appointments_select on public.appointments for select using (public.is_shop_member(shop_id));
drop policy if exists appointments_write on public.appointments;
create policy appointments_write on public.appointments for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

drop policy if exists reservations_select on public.reservations;
create policy reservations_select on public.reservations for select using (public.is_shop_member(shop_id));
drop policy if exists reservations_write on public.reservations;
create policy reservations_write on public.reservations for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

drop policy if exists reservation_services_select on public.reservation_services;
create policy reservation_services_select on public.reservation_services for select using (public.is_shop_member(shop_id));
drop policy if exists reservation_services_write on public.reservation_services;
create policy reservation_services_write on public.reservation_services for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

drop policy if exists transactions_select on public.transactions;
create policy transactions_select on public.transactions for select using (public.is_shop_member(shop_id));
drop policy if exists transactions_write on public.transactions;
create policy transactions_write on public.transactions for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));

drop policy if exists blocked_slots_select on public.blocked_time_slots;
create policy blocked_slots_select on public.blocked_time_slots for select using (public.is_shop_member(shop_id));
drop policy if exists blocked_slots_write on public.blocked_time_slots;
create policy blocked_slots_write on public.blocked_time_slots for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select using (public.is_shop_member(shop_id));
drop policy if exists notifications_write on public.notifications;
create policy notifications_write on public.notifications for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

drop policy if exists chat_threads_select on public.chat_threads;
create policy chat_threads_select on public.chat_threads for select using (public.is_shop_member(shop_id));
drop policy if exists chat_threads_write on public.chat_threads;
create policy chat_threads_write on public.chat_threads for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

drop policy if exists chat_messages_select on public.chat_messages;
create policy chat_messages_select on public.chat_messages for select using (public.is_shop_member(shop_id));
drop policy if exists chat_messages_write on public.chat_messages;
create policy chat_messages_write on public.chat_messages for all using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id));

drop policy if exists loyalty_select on public.loyalty_ledger;
create policy loyalty_select on public.loyalty_ledger for select using (public.is_shop_member(shop_id));
drop policy if exists loyalty_write on public.loyalty_ledger;
create policy loyalty_write on public.loyalty_ledger for all using (public.has_shop_role(shop_id, array['owner','admin','superadmin','barber']::public.member_role[])) with check (public.has_shop_role(shop_id, array['owner','admin','superadmin','barber']::public.member_role[]));

drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select using (public.has_shop_role(shop_id, array['owner','admin','superadmin']::public.member_role[]));
