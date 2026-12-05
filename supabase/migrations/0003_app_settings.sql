-- App settings table (Task 2.3)

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

create policy app_settings_select_public
on public.app_settings for select
to anon, authenticated
using (true);

create policy app_settings_admin_all
on public.app_settings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into public.app_settings (key, value)
values ('require_college_email', 'false'::jsonb)
on conflict (key) do nothing;
