-- Atomic 10-active-listing limit and status transition guard on items (Task 3.4)

create or replace function public.enforce_active_item_limit()
returns trigger
language plpgsql
as $$
declare
  active_count integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.owner_id::text));

  select count(*)
  into active_count
  from public.items
  where owner_id = new.owner_id
    and status in ('available', 'reserved');

  if active_count >= 10 then
    raise exception 'Active listing limit reached (max 10)';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_active_item_limit on public.items;
create trigger trg_enforce_active_item_limit
before insert on public.items
for each row execute function public.enforce_active_item_limit();

create or replace function public.protect_item_system_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null
     and current_setting('campusshare.trusted_rpc', true) is distinct from 'on' then
    if old.status not in ('available', 'hidden') then
      raise exception 'This item can no longer be edited directly';
    end if;

    if new.id is distinct from old.id
       or new.owner_id is distinct from old.owner_id
       or new.reserved_for is distinct from old.reserved_for
       or new.taken_by is distinct from old.taken_by
       or new.final_price is distinct from old.final_price
       or new.taken_at is distinct from old.taken_at
       or new.created_at is distinct from old.created_at
       or new.status not in ('available', 'hidden') then
      raise exception 'Cannot modify protected item fields';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_item_system_fields on public.items;
create trigger trg_protect_item_system_fields
before update on public.items
for each row execute function public.protect_item_system_fields();
