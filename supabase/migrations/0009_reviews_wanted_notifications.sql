-- Phase 7: Reviews, Wanted-post chats, and database notification triggers

-- 1. Reviews RPC + average rating trigger
create or replace function public.update_profile_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_user uuid := coalesce(new.reviewee_id, old.reviewee_id);
  avg_val numeric(3, 2);
  cnt_val integer;
begin
  perform set_config('campusshare.trusted_rpc', 'on', true);

  select
    coalesce(round(avg(rating)::numeric, 2), 0),
    count(*)::integer
  into avg_val, cnt_val
  from public.reviews
  where reviewee_id = target_user;

  update public.profiles
  set
    rating_avg = avg_val,
    rating_count = cnt_val
  where id = target_user;

  return null;
end;
$$;

drop trigger if exists trg_update_profile_rating on public.reviews;
create trigger trg_update_profile_rating
after insert or update or delete on public.reviews
for each row execute function public.update_profile_rating();

create or replace function public.submit_review(
  p_item_id uuid,
  p_rating integer,
  p_comment text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_item public.items%rowtype;
  target_reviewee uuid;
  clean_comment text := left(trim(coalesce(p_comment, '')), 500);
  new_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_not_blocked() then
    raise exception 'This account has been blocked.';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5.';
  end if;

  select * into target_item from public.items where id = p_item_id;
  if not found then
    raise exception 'Item not found.';
  end if;

  if target_item.status <> 'taken' or target_item.taken_by is null then
    raise exception 'You can only rate after the handover is marked taken.';
  end if;

  if uid = target_item.owner_id then
    target_reviewee := target_item.taken_by;
  elsif uid = target_item.taken_by then
    target_reviewee := target_item.owner_id;
  else
    raise exception 'Only deal participants can rate this handover.';
  end if;

  insert into public.reviews (item_id, reviewer_id, reviewee_id, rating, comment)
  values (p_item_id, uid, target_reviewee, p_rating, clean_comment)
  returning id into new_id;

  return new_id;
end;
$$;

grant execute on function public.submit_review(uuid, integer, text) to authenticated;

-- 2. Wanted-post conversations support
alter table public.conversations
  alter column item_id drop not null,
  add column if not exists wanted_post_id uuid references public.wanted_posts (id) on delete cascade;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'conversations_target_check'
  ) then
    alter table public.conversations
      add constraint conversations_target_check
      check (num_nonnulls(item_id, wanted_post_id) = 1);
  end if;
end $$;

create unique index if not exists conversations_wanted_seeker_uidx
  on public.conversations (wanted_post_id, seeker_id)
  where wanted_post_id is not null;

create or replace function public.enforce_message_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conv public.conversations%rowtype;
  item_status text;
  wanted_status text;
begin
  new.body := trim(coalesce(new.body, ''));
  if char_length(new.body) < 1 or char_length(new.body) > 1000 then
    raise exception 'Message must be 1 to 1000 characters.';
  end if;

  select * into conv from public.conversations where id = new.conversation_id;
  if not found then
    raise exception 'Conversation not found.';
  end if;

  if new.kind = 'text' then
    if new.sender_id is null or new.sender_id not in (conv.owner_id, conv.seeker_id) then
      raise exception 'Only participants can send messages.';
    end if;

    if exists (select 1 from public.profiles where id = new.sender_id and is_blocked = true) then
      raise exception 'This account has been blocked.';
    end if;

    if conv.item_id is not null then
      select status into item_status from public.items where id = conv.item_id;
      if item_status in ('taken', 'removed') then
        raise exception 'This conversation is closed.';
      end if;
    elsif conv.wanted_post_id is not null then
      select status into wanted_status from public.wanted_posts where id = conv.wanted_post_id;
      if wanted_status = 'closed' then
        raise exception 'This wanted post is closed.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.start_wanted_conversation(p_wanted_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_post public.wanted_posts%rowtype;
  existing_id uuid;
  recent_count integer;
  new_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_onboarded() then
    raise exception 'Complete your profile or check account status first.';
  end if;

  select * into target_post from public.wanted_posts where id = p_wanted_id;
  if not found then
    raise exception 'Wanted post not found.';
  end if;

  if target_post.user_id = uid then
    raise exception 'You cannot reply to your own wanted post.';
  end if;

  select id into existing_id
  from public.conversations
  where wanted_post_id = p_wanted_id and seeker_id = uid;

  if existing_id is not null then
    return existing_id;
  end if;

  if target_post.status <> 'open' then
    raise exception 'This wanted post is no longer open.';
  end if;

  select count(*) into recent_count
  from public.conversations
  where seeker_id = uid
    and created_at > now() - interval '1 hour';

  if recent_count >= 5 then
    raise exception 'Too many new chats. Try again in a little while.';
  end if;

  insert into public.conversations (wanted_post_id, owner_id, seeker_id)
  values (p_wanted_id, target_post.user_id, uid)
  returning id into new_id;

  return new_id;
end;
$$;

grant execute on function public.start_wanted_conversation(uuid) to authenticated;

-- 3. In-app notification triggers
create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conv public.conversations%rowtype;
  recipient uuid;
  notif_type text;
begin
  if new.kind not in ('text', 'offer') or new.sender_id is null then
    return new;
  end if;

  select * into conv from public.conversations where id = new.conversation_id;
  if not found then
    return new;
  end if;

  recipient := case when new.sender_id = conv.owner_id then conv.seeker_id else conv.owner_id end;
  notif_type := case when new.kind = 'offer' then 'new_offer' else 'new_message' end;

  insert into public.notifications (user_id, type, data)
  values (
    recipient,
    notif_type,
    jsonb_build_object(
      'conversation_id', conv.id,
      'item_id', conv.item_id,
      'wanted_post_id', conv.wanted_post_id,
      'preview', left(new.body, 80)
    )
  );

  return new;
end;
$$;

drop trigger if exists trg_notify_on_message on public.messages;
create trigger trg_notify_on_message
after insert on public.messages
for each row execute function public.notify_on_message();

create or replace function public.notify_on_offer_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status
     and new.status in ('accepted', 'rejected', 'countered') then
    insert into public.notifications (user_id, type, data)
    values (
      new.from_user,
      'offer_' || new.status,
      jsonb_build_object(
        'conversation_id', new.conversation_id,
        'item_id', new.item_id,
        'offer_id', new.id
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_on_offer_update on public.offers;
create trigger trg_notify_on_offer_update
after update on public.offers
for each row execute function public.notify_on_offer_update();

create or replace function public.notify_on_item_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
begin
  if old.status = 'reserved' and new.status = 'available' then
    if old.owner_id is distinct from actor then
      insert into public.notifications (user_id, type, data)
      values (
        old.owner_id,
        'reservation_cancelled',
        jsonb_build_object('item_id', new.id, 'title', new.title)
      );
    end if;
    if old.reserved_for is not null and old.reserved_for is distinct from actor then
      insert into public.notifications (user_id, type, data)
      values (
        old.reserved_for,
        'reservation_cancelled',
        jsonb_build_object('item_id', new.id, 'title', new.title)
      );
    end if;
  elsif old.status = 'reserved' and new.status = 'taken' and new.taken_by is not null then
    insert into public.notifications (user_id, type, data)
    values
      (new.owner_id, 'item_taken', jsonb_build_object('item_id', new.id, 'title', new.title)),
      (new.taken_by, 'item_taken', jsonb_build_object('item_id', new.id, 'title', new.title));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_on_item_status on public.items;
create trigger trg_notify_on_item_status
after update on public.items
for each row execute function public.notify_on_item_status();

create or replace function public.notify_on_wanted_chat()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.wanted_post_id is not null then
    insert into public.notifications (user_id, type, data)
    values (
      new.owner_id,
      'wanted_response',
      jsonb_build_object('conversation_id', new.id, 'wanted_post_id', new.wanted_post_id)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_on_wanted_chat on public.conversations;
create trigger trg_notify_on_wanted_chat
after insert on public.conversations
for each row execute function public.notify_on_wanted_chat();

-- Enable realtime on notifications
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
