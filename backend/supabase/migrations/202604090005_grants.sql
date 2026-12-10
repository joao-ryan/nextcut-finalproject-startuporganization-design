-- Grants for Supabase API roles.
-- Run this in Supabase SQL Editor if you see: "permission denied for table ..." (42501)
-- Safe to re-run.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select, update on all sequences in schema public to anon, authenticated, service_role;
grant execute on all routines in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select, update on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on routines to anon, authenticated, service_role;

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';
