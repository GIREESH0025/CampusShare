-- Fixes for Supabase Security & Performance Advisor findings

-- 1. Fix mutable search_path on trigger functions
alter function public.protect_profile_system_fields() set search_path = public;
alter function public.protect_notification_fields() set search_path = public;
alter function public.enforce_active_item_limit() set search_path = public;
alter function public.protect_item_system_fields() set search_path = public;

-- 2. Replace SECURITY DEFINER views with narrow read-only RPCs
drop view if exists public.public_listings;
drop view if exists public.public_wanted_posts;

create or replace function public.get_public_listings(
  p_search text default '',
  p_category text default 'All',
  p_listing_type text default 'all',
  p_min_price integer default null,
  p_max_price integer default null,
  p_condition text default 'All',
  p_offset integer default 0,
  p_limit integer default 21
)
returns table (
  id uuid,
  title text,
  category text,
  listing_type text,
  price integer,
  swap_wanted text,
  condition text,
  photos text[],
  status text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.id,
    i.title,
    i.category,
    i.listing_type,
    i.price,
    i.swap_wanted,
    i.condition,
    i.photos,
    i.status,
    i.created_at
  from public.items i
  where i.status in ('available', 'reserved')
    and (
      nullif(trim(coalesce(p_search, '')), '') is null
      or i.title ilike '%' || replace(replace(trim(p_search), '%', ''), '_', '') || '%'
    )
    and (p_category is null or p_category = 'All' or i.category = p_category)
    and (p_listing_type is null or p_listing_type = 'all' or i.listing_type = p_listing_type)
    and (p_condition is null or p_condition = 'All' or i.condition = p_condition)
    and (p_min_price is null or i.price >= p_min_price)
    and (p_max_price is null or i.price <= p_max_price)
  order by i.created_at desc
  offset greatest(coalesce(p_offset, 0), 0)
  limit least(greatest(coalesce(p_limit, 21), 1), 50);
$$;

create or replace function public.get_public_wanted_posts(
  p_category text default 'All'
)
returns table (
  id uuid,
  title text,
  category text,
  needed_by date,
  status text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    w.id,
    w.title,
    w.category,
    w.needed_by,
    w.status,
    w.created_at
  from public.wanted_posts w
  where w.status = 'open'
    and (p_category is null or p_category = 'All' or w.category = p_category)
  order by w.created_at desc
  limit 100;
$$;

-- 3. Fix Auth RLS Initialization Plan: wrap auth.uid() in (select auth.uid())
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles for update
to authenticated
using ((select auth.uid()) = id and public.is_not_blocked())
with check ((select auth.uid()) = id and public.is_not_blocked());

drop policy if exists items_select_authenticated on public.items;
create policy items_select_authenticated
on public.items for select
to authenticated
using (
  status in ('available', 'reserved', 'taken')
  or owner_id = (select auth.uid())
  or public.is_admin()
);

drop policy if exists items_insert_own on public.items;
create policy items_insert_own
on public.items for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and public.is_onboarded()
  and status = 'available'
  and reserved_for is null
  and taken_by is null
  and final_price is null
  and (
    select count(*)
    from public.items i
    where i.owner_id = (select auth.uid())
      and i.status in ('available', 'reserved')
  ) < 10
);

drop policy if exists items_update_own on public.items;
create policy items_update_own
on public.items for update
to authenticated
using (
  owner_id = (select auth.uid())
  and public.is_not_blocked()
  and status in ('available', 'hidden')
)
with check (
  owner_id = (select auth.uid())
  and public.is_not_blocked()
  and status in ('available', 'hidden')
  and reserved_for is null
  and taken_by is null
  and final_price is null
);

drop policy if exists items_delete_own on public.items;
create policy items_delete_own
on public.items for delete
to authenticated
using (
  owner_id = (select auth.uid())
  and public.is_not_blocked()
  and status in ('available', 'hidden')
);

drop policy if exists conversations_select_participants on public.conversations;
create policy conversations_select_participants
on public.conversations for select
to authenticated
using ((select auth.uid()) in (owner_id, seeker_id));

drop policy if exists offers_select_participants on public.offers;
create policy offers_select_participants
on public.offers for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (select auth.uid()) in (c.owner_id, c.seeker_id)
  )
);

drop policy if exists messages_select_participants on public.messages;
create policy messages_select_participants
on public.messages for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (select auth.uid()) in (c.owner_id, c.seeker_id)
  )
);

drop policy if exists messages_insert_participant on public.messages;
create policy messages_insert_participant
on public.messages for insert
to authenticated
with check (
  sender_id = (select auth.uid())
  and kind = 'text'
  and offer_id is null
  and public.is_onboarded()
  and exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (select auth.uid()) in (c.owner_id, c.seeker_id)
  )
);

drop policy if exists wanted_select_authenticated on public.wanted_posts;
create policy wanted_select_authenticated
on public.wanted_posts for select
to authenticated
using (
  status = 'open'
  or user_id = (select auth.uid())
  or public.is_admin()
);

drop policy if exists wanted_insert_own on public.wanted_posts;
create policy wanted_insert_own
on public.wanted_posts for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and public.is_onboarded()
  and status = 'open'
);

drop policy if exists wanted_update_own on public.wanted_posts;
create policy wanted_update_own
on public.wanted_posts for update
to authenticated
using (user_id = (select auth.uid()) and public.is_not_blocked())
with check (
  user_id = (select auth.uid())
  and public.is_not_blocked()
  and status in ('open', 'fulfilled', 'closed')
);

drop policy if exists wanted_delete_own on public.wanted_posts;
create policy wanted_delete_own
on public.wanted_posts for delete
to authenticated
using (user_id = (select auth.uid()) and public.is_not_blocked());

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
on public.notifications for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
on public.notifications for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists reports_select_own_or_admin on public.reports;
create policy reports_select_own_or_admin
on public.reports for select
to authenticated
using (reporter_id = (select auth.uid()) or public.is_admin());

-- 4. Fix Multiple Permissive Policies on app_settings
drop policy if exists app_settings_admin_all on public.app_settings;
create policy app_settings_admin_insert
on public.app_settings for insert
to authenticated
with check (public.is_admin());

create policy app_settings_admin_update
on public.app_settings for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy app_settings_admin_delete
on public.app_settings for delete
to authenticated
using (public.is_admin());

-- 5. Stop anonymous directory listing on storage.objects (public URLs still load images)
drop policy if exists item_photos_public_read on storage.objects;
drop policy if exists item_photos_authenticated_insert on storage.objects;
drop policy if exists item_photos_owner_update on storage.objects;
drop policy if exists item_photos_owner_delete on storage.objects;

create policy item_photos_owner_select
on storage.objects for select
to authenticated
using (
  bucket_id = 'item-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy item_photos_authenticated_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'item-photos'
  and public.is_onboarded()
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) >= 2
);

create policy item_photos_owner_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'item-photos'
  and public.is_not_blocked()
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'item-photos'
  and public.is_not_blocked()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy item_photos_owner_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'item-photos'
  and public.is_not_blocked()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- 6. Revoke PUBLIC/anon EXECUTE on triggers, cron, and authenticated-only RPCs
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.protect_profile_system_fields() from public, anon, authenticated;
revoke all on function public.protect_notification_fields() from public, anon, authenticated;
revoke all on function public.enforce_active_item_limit() from public, anon, authenticated;
revoke all on function public.protect_item_system_fields() from public, anon, authenticated;
revoke all on function public.sync_conversation_on_message() from public, anon, authenticated;
revoke all on function public.enforce_message_rules() from public, anon, authenticated;
revoke all on function public.enforce_conversation_rate_limit() from public, anon, authenticated;
revoke all on function public.update_profile_rating() from public, anon, authenticated;
revoke all on function public.notify_on_message() from public, anon, authenticated;
revoke all on function public.notify_on_offer_update() from public, anon, authenticated;
revoke all on function public.notify_on_item_status() from public, anon, authenticated;
revoke all on function public.notify_on_wanted_chat() from public, anon, authenticated;
revoke all on function public.cleanup_old_messages() from public, anon, authenticated;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.is_not_blocked() from public, anon;
grant execute on function public.is_not_blocked() to authenticated;

revoke all on function public.is_onboarded() from public, anon;
grant execute on function public.is_onboarded() to authenticated;

revoke all on function public.start_conversation(uuid) from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

revoke all on function public.make_offer(uuid, integer, text) from public, anon;
grant execute on function public.make_offer(uuid, integer, text) to authenticated;

revoke all on function public.counter_offer(uuid, integer, text) from public, anon;
grant execute on function public.counter_offer(uuid, integer, text) to authenticated;

revoke all on function public.reject_offer(uuid) from public, anon;
grant execute on function public.reject_offer(uuid) to authenticated;

revoke all on function public.accept_offer(uuid) from public, anon;
grant execute on function public.accept_offer(uuid) to authenticated;

revoke all on function public.cancel_reservation(uuid) from public, anon;
grant execute on function public.cancel_reservation(uuid) to authenticated;

revoke all on function public.mark_taken(uuid) from public, anon;
grant execute on function public.mark_taken(uuid) to authenticated;

revoke all on function public.submit_review(uuid, integer, text) from public, anon;
grant execute on function public.submit_review(uuid, integer, text) to authenticated;

revoke all on function public.start_wanted_conversation(uuid) from public, anon;
grant execute on function public.start_wanted_conversation(uuid) to authenticated;

revoke all on function public.submit_report(text, uuid, text, text, uuid) from public, anon;
grant execute on function public.submit_report(text, uuid, text, text, uuid) to authenticated;

revoke all on function public.admin_get_stats() from public, anon;
grant execute on function public.admin_get_stats() to authenticated;

revoke all on function public.admin_dismiss_report(uuid, text) from public, anon;
grant execute on function public.admin_dismiss_report(uuid, text) to authenticated;

revoke all on function public.admin_remove_item(uuid, uuid, text) from public, anon;
grant execute on function public.admin_remove_item(uuid, uuid, text) to authenticated;

revoke all on function public.admin_warn_user(uuid, uuid, text) from public, anon;
grant execute on function public.admin_warn_user(uuid, uuid, text) to authenticated;

revoke all on function public.admin_block_user(uuid, boolean, uuid, text) from public, anon;
grant execute on function public.admin_block_user(uuid, boolean, uuid, text) to authenticated;

revoke all on function public.get_public_listings(text, text, text, integer, integer, text, integer, integer) from public;
grant execute on function public.get_public_listings(text, text, text, integer, integer, text, integer, integer) to anon, authenticated;

revoke all on function public.get_public_wanted_posts(text) from public;
grant execute on function public.get_public_wanted_posts(text) to anon, authenticated;

-- 7. Add missing foreign key indexes
create index if not exists conversations_wanted_post_idx on public.conversations (wanted_post_id);
create index if not exists conversations_last_sender_idx on public.conversations (last_message_sender_id);
create index if not exists items_reserved_for_idx on public.items (reserved_for);
create index if not exists items_taken_by_idx on public.items (taken_by);
create index if not exists messages_sender_idx on public.messages (sender_id);
create index if not exists messages_offer_idx on public.messages (offer_id);
create index if not exists offers_item_idx on public.offers (item_id);
create index if not exists offers_from_user_idx on public.offers (from_user);
create index if not exists offers_parent_offer_idx on public.offers (parent_offer_id);
create index if not exists reports_reporter_idx on public.reports (reporter_id);
create index if not exists reports_resolved_by_idx on public.reports (resolved_by);
create index if not exists reviews_reviewer_idx on public.reviews (reviewer_id);
create index if not exists reviews_reviewee_idx on public.reviews (reviewee_id);
create index if not exists wanted_user_idx on public.wanted_posts (user_id);
