-- Phase 5: Chat schema updates, start_conversation RPC, message limits, and realtime

alter table public.conversations
  add column if not exists owner_last_read_at timestamptz not null default now(),
  add column if not exists seeker_last_read_at timestamptz not null default now(),
  add column if not exists last_message_sender_id uuid references public.profiles (id) on delete set null,
  add column if not exists last_message_preview text not null default '';

-- Keep conversation metadata in sync on new messages
create or replace function public.sync_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set
    last_message_at = new.created_at,
    last_message_sender_id = new.sender_id,
    last_message_preview = left(new.body, 140),
    owner_last_read_at = case
      when new.sender_id = owner_id then new.created_at
      else owner_last_read_at
    end,
    seeker_last_read_at = case
      when new.sender_id = seeker_id then new.created_at
      else seeker_last_read_at
    end
  where id = new.conversation_id;

  return new;
end;
$$;

drop trigger if exists trg_sync_conversation_on_message on public.messages;
create trigger trg_sync_conversation_on_message
after insert on public.messages
for each row execute function public.sync_conversation_on_message();

-- Enforce non-empty, <= 1000 chars, not blocked, and participant check
create or replace function public.enforce_message_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conv public.conversations%rowtype;
  item_status text;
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

    select status into item_status from public.items where id = conv.item_id;
    if item_status in ('taken', 'removed') then
      raise exception 'This conversation is closed.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_message_rules on public.messages;
create trigger trg_enforce_message_rules
before insert on public.messages
for each row execute function public.enforce_message_rules();

-- Start or resume a conversation on an available item (max 5 new chats/hour)
create or replace function public.start_conversation(p_item_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_item public.items%rowtype;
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

  select * into target_item from public.items where id = p_item_id;
  if not found then
    raise exception 'Item not found.';
  end if;

  if target_item.owner_id = uid then
    raise exception 'You cannot chat on your own listing.';
  end if;

  select id into existing_id
  from public.conversations
  where item_id = p_item_id and seeker_id = uid;

  if existing_id is not null then
    return existing_id;
  end if;

  if target_item.status = 'reserved' then
    raise exception 'This item is reserved.';
  end if;

  if target_item.status <> 'available' then
    raise exception 'This item is no longer available.';
  end if;

  select count(*) into recent_count
  from public.conversations
  where seeker_id = uid
    and created_at > now() - interval '1 hour';

  if recent_count >= 5 then
    raise exception 'Too many new chats. Try again in a little while.';
  end if;

  insert into public.conversations (item_id, owner_id, seeker_id)
  values (p_item_id, target_item.owner_id, uid)
  returning id into new_id;

  return new_id;
end;
$$;

grant execute on function public.start_conversation(uuid) to authenticated;

-- Mark a conversation as read for the caller only
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    return;
  end if;

  update public.conversations
  set
    owner_last_read_at = case when owner_id = uid then now() else owner_last_read_at end,
    seeker_last_read_at = case when seeker_id = uid then now() else seeker_last_read_at end
  where id = p_conversation_id
    and uid in (owner_id, seeker_id);
end;
$$;

grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- Enable realtime on messages and conversations
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
end $$;
