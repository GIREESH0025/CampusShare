-- CampusShare RLS policies and privilege guards (Task 2.2)

-- Helper functions
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

create or replace function public.is_not_blocked()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select not is_blocked from public.profiles where id = auth.uid()),
    false
  );
$$;

create or replace function public.is_onboarded()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_blocked = false
      and char_length(trim(full_name)) >= 2
      and year is not null
      and char_length(trim(coalesce(department, ''))) >= 2
      and residence in ('hostel', 'day_scholar')
  );
$$;

-- Block client-side tampering with system profile columns
create or replace function public.protect_profile_system_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null
     and current_setting('campusshare.trusted_rpc', true) is distinct from 'on' then
    if new.id is distinct from old.id
       or new.is_admin is distinct from old.is_admin
       or new.is_blocked is distinct from old.is_blocked
       or new.college_verified is distinct from old.college_verified
       or new.rating_avg is distinct from old.rating_avg
       or new.rating_count is distinct from old.rating_count
       or new.created_at is distinct from old.created_at then
      raise exception 'Cannot modify protected profile fields';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_system_fields on public.profiles;
create trigger trg_protect_profile_system_fields
before update on public.profiles
for each row execute function public.protect_profile_system_fields();

-- Profiles
create policy profiles_select_authenticated
on public.profiles for select
to authenticated
using (true);

create policy profiles_update_own
on public.profiles for update
to authenticated
using (auth.uid() = id and public.is_not_blocked())
with check (auth.uid() = id and public.is_not_blocked());

-- Items (full details require sign-in; public browse uses public_listings view)
create policy items_select_authenticated
on public.items for select
to authenticated
using (
  status in ('available', 'reserved', 'taken')
  or owner_id = auth.uid()
  or public.is_admin()
);

create policy items_insert_own
on public.items for insert
to authenticated
with check (
  owner_id = auth.uid()
  and public.is_onboarded()
  and status = 'available'
  and reserved_for is null
  and taken_by is null
  and final_price is null
  and (
    select count(*)
    from public.items i
    where i.owner_id = auth.uid()
      and i.status in ('available', 'reserved')
  ) < 10
);

create policy items_update_own
on public.items for update
to authenticated
using (
  owner_id = auth.uid()
  and public.is_not_blocked()
  and status in ('available', 'hidden')
)
with check (
  owner_id = auth.uid()
  and public.is_not_blocked()
  and status in ('available', 'hidden')
  and reserved_for is null
  and taken_by is null
  and final_price is null
);

create policy items_delete_own
on public.items for delete
to authenticated
using (
  owner_id = auth.uid()
  and public.is_not_blocked()
  and status in ('available', 'hidden')
);

-- Safe anonymous browse view (no owner_id, description, or meetup_point)
create or replace view public.public_listings
with (security_barrier = true) as
select
  id,
  title,
  category,
  listing_type,
  price,
  swap_wanted,
  condition,
  photos,
  status,
  created_at
from public.items
where status in ('available', 'reserved');

grant select on public.public_listings to anon, authenticated;

-- Conversations, offers, messages (participants only; admins cannot browse chats)
create policy conversations_select_participants
on public.conversations for select
to authenticated
using (auth.uid() in (owner_id, seeker_id));

create policy offers_select_participants
on public.offers for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.owner_id, c.seeker_id)
  )
);

create policy messages_select_participants
on public.messages for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.owner_id, c.seeker_id)
  )
);

create policy messages_insert_participant
on public.messages for insert
to authenticated
with check (
  sender_id = auth.uid()
  and kind = 'text'
  and offer_id is null
  and public.is_onboarded()
  and exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.owner_id, c.seeker_id)
  )
);

-- Reviews (signed-in read; inserts happen via submit_review RPC)
create policy reviews_select_authenticated
on public.reviews for select
to authenticated
using (true);

-- Wanted posts
create policy wanted_select_authenticated
on public.wanted_posts for select
to authenticated
using (
  status = 'open'
  or user_id = auth.uid()
  or public.is_admin()
);

create policy wanted_insert_own
on public.wanted_posts for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.is_onboarded()
  and status = 'open'
);

create policy wanted_update_own
on public.wanted_posts for update
to authenticated
using (user_id = auth.uid() and public.is_not_blocked())
with check (
  user_id = auth.uid()
  and public.is_not_blocked()
  and status in ('open', 'fulfilled', 'closed')
);

create policy wanted_delete_own
on public.wanted_posts for delete
to authenticated
using (user_id = auth.uid() and public.is_not_blocked());

create or replace view public.public_wanted_posts
with (security_barrier = true) as
select
  id,
  title,
  category,
  needed_by,
  status,
  created_at
from public.wanted_posts
where status = 'open';

grant select on public.public_wanted_posts to anon, authenticated;

-- Notifications (owner can read and mark as read)
create or replace function public.protect_notification_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null
     and current_setting('campusshare.trusted_rpc', true) is distinct from 'on' then
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id
       or new.type is distinct from old.type
       or new.data is distinct from old.data
       or new.created_at is distinct from old.created_at then
      raise exception 'Only read state can be updated on notifications';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_notification_fields on public.notifications;
create trigger trg_protect_notification_fields
before update on public.notifications
for each row execute function public.protect_notification_fields();

create policy notifications_select_own
on public.notifications for select
to authenticated
using (user_id = auth.uid());

create policy notifications_update_own
on public.notifications for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Reports (reporter sees own reports; admins see all)
create policy reports_select_own_or_admin
on public.reports for select
to authenticated
using (reporter_id = auth.uid() or public.is_admin());
