-- Auto-create a profile row on signup (Google or email OTP) (Task 2.4)

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
begin
  raw_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  );
  raw_name := left(trim(raw_name), 80);

  insert into public.profiles (id, full_name)
  values (new.id, raw_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Backfill any user created before this trigger ran
insert into public.profiles (id, full_name)
select
  u.id,
  left(trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')), 80)
from auth.users u
on conflict (id) do nothing;
