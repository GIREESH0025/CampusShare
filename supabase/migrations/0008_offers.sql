-- Phase 6: Offers, atomic reservation lock, cancel reservation, and mark taken

create or replace function public.make_offer(
  p_conversation_id uuid,
  p_amount integer default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  conv public.conversations%rowtype;
  target_item public.items%rowtype;
  clean_note text := nullif(trim(coalesce(p_note, '')), '');
  msg_body text;
  new_offer_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_onboarded() then
    raise exception 'Complete your profile or check account status first.';
  end if;

  select * into conv from public.conversations where id = p_conversation_id for update;
  if not found or uid not in (conv.owner_id, conv.seeker_id) then
    raise exception 'Conversation not found.';
  end if;

  select * into target_item from public.items where id = conv.item_id for update;
  if not found then
    raise exception 'Item not found.';
  end if;

  if target_item.status = 'reserved' then
    raise exception 'This item is reserved.';
  end if;

  if target_item.status <> 'available' then
    raise exception 'This item is no longer available.';
  end if;

  if exists (
    select 1 from public.offers
    where conversation_id = p_conversation_id and status = 'pending'
  ) then
    raise exception 'There is already a pending offer in this chat.';
  end if;

  if target_item.listing_type = 'sell' then
    if p_amount is null or p_amount <= 0 then
      raise exception 'Enter an offer amount above 0.';
    end if;
    msg_body := 'Offer: ₹' || p_amount;
  elsif target_item.listing_type = 'free' then
    p_amount := null;
    msg_body := coalesce(clean_note, 'Requested this item.');
  else
    p_amount := null;
    if clean_note is null or char_length(clean_note) < 2 then
      raise exception 'Describe what you want to swap.';
    end if;
    msg_body := 'Swap proposal: ' || left(clean_note, 140);
  end if;

  insert into public.offers (conversation_id, item_id, from_user, amount, note, status)
  values (p_conversation_id, conv.item_id, uid, p_amount, clean_note, 'pending')
  returning id into new_offer_id;

  insert into public.messages (conversation_id, sender_id, kind, body, offer_id)
  values (p_conversation_id, uid, 'offer', msg_body, new_offer_id);

  return new_offer_id;
end;
$$;

grant execute on function public.make_offer(uuid, integer, text) to authenticated;

create or replace function public.counter_offer(
  p_offer_id uuid,
  p_amount integer default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prev_offer public.offers%rowtype;
  conv public.conversations%rowtype;
  target_item public.items%rowtype;
  clean_note text := nullif(trim(coalesce(p_note, '')), '');
  msg_body text;
  new_offer_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_onboarded() then
    raise exception 'Complete your profile or check account status first.';
  end if;

  select * into prev_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Offer not found.';
  end if;

  select * into conv from public.conversations where id = prev_offer.conversation_id for update;
  if not found or uid not in (conv.owner_id, conv.seeker_id) then
    raise exception 'Conversation not found.';
  end if;

  if prev_offer.status <> 'pending' then
    raise exception 'This offer is no longer pending.';
  end if;

  if prev_offer.from_user = uid then
    raise exception 'Wait for the other student to respond before countering.';
  end if;

  select * into target_item from public.items where id = prev_offer.item_id for update;
  if not found or target_item.status <> 'available' then
    raise exception 'This item is no longer available.';
  end if;

  if target_item.listing_type = 'sell' then
    if p_amount is null or p_amount <= 0 then
      raise exception 'Enter a counter amount above 0.';
    end if;
    msg_body := 'Counter offer: ₹' || p_amount;
  elsif target_item.listing_type = 'swap' then
    p_amount := null;
    if clean_note is null or char_length(clean_note) < 2 then
      raise exception 'Describe your counter swap offer.';
    end if;
    msg_body := 'Counter swap: ' || left(clean_note, 140);
  else
    raise exception 'Free item requests cannot be countered.';
  end if;

  update public.offers
  set status = 'countered'
  where id = prev_offer.id;

  insert into public.offers (
    conversation_id, item_id, from_user, amount, note, status, parent_offer_id
  )
  values (
    conv.id, conv.item_id, uid, p_amount, clean_note, 'pending', prev_offer.id
  )
  returning id into new_offer_id;

  insert into public.messages (conversation_id, sender_id, kind, body, offer_id)
  values (conv.id, uid, 'offer', msg_body, new_offer_id);

  return new_offer_id;
end;
$$;

grant execute on function public.counter_offer(uuid, integer, text) to authenticated;

create or replace function public.reject_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  offer_row public.offers%rowtype;
  conv public.conversations%rowtype;
  next_status text;
  sys_msg text;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_not_blocked() then
    raise exception 'This account has been blocked.';
  end if;

  select * into offer_row from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Offer not found.';
  end if;

  select * into conv from public.conversations where id = offer_row.conversation_id;
  if not found or uid not in (conv.owner_id, conv.seeker_id) then
    raise exception 'Conversation not found.';
  end if;

  if offer_row.status <> 'pending' then
    raise exception 'This offer is no longer pending.';
  end if;

  if offer_row.from_user = uid then
    next_status := 'withdrawn';
    sys_msg := 'Offer withdrawn.';
  else
    next_status := 'rejected';
    sys_msg := 'Offer declined.';
  end if;

  update public.offers set status = next_status where id = offer_row.id;

  insert into public.messages (conversation_id, sender_id, kind, body)
  values (conv.id, null, 'system', sys_msg);
end;
$$;

grant execute on function public.reject_offer(uuid) to authenticated;

create or replace function public.accept_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  offer_row public.offers%rowtype;
  conv public.conversations%rowtype;
  target_item public.items%rowtype;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_onboarded() then
    raise exception 'Complete your profile or check account status first.';
  end if;

  select * into offer_row from public.offers where id = p_offer_id;
  if not found then
    raise exception 'Offer not found.';
  end if;

  -- Lock the item row first so two concurrent accepts cannot both reserve
  select * into target_item from public.items where id = offer_row.item_id for update;
  if not found then
    raise exception 'Item not found.';
  end if;

  select * into offer_row from public.offers where id = p_offer_id for update;
  select * into conv from public.conversations where id = offer_row.conversation_id;

  if not found or uid not in (conv.owner_id, conv.seeker_id) then
    raise exception 'Conversation not found.';
  end if;

  if offer_row.from_user = uid then
    raise exception 'You cannot accept your own offer.';
  end if;

  if target_item.status = 'reserved' then
    raise exception 'This item is reserved.';
  end if;

  if target_item.status <> 'available' then
    raise exception 'This item is no longer available.';
  end if;

  if offer_row.status <> 'pending' then
    raise exception 'This offer is no longer pending.';
  end if;

  update public.offers
  set status = 'accepted'
  where id = offer_row.id;

  update public.offers
  set status = 'withdrawn'
  where item_id = target_item.id
    and id <> offer_row.id
    and status = 'pending';

  update public.items
  set
    status = 'reserved',
    reserved_for = conv.seeker_id,
    final_price = case
      when target_item.listing_type = 'sell' then offer_row.amount
      when target_item.listing_type = 'free' then 0
      else null
    end
  where id = target_item.id;

  insert into public.messages (conversation_id, sender_id, kind, body)
  values (conv.id, null, 'system', 'Offer accepted. Item is now reserved.');

  insert into public.messages (conversation_id, sender_id, kind, body)
  select c.id, null, 'system', 'This item is reserved.'
  from public.conversations c
  where c.item_id = target_item.id
    and c.id <> conv.id;
end;
$$;

grant execute on function public.accept_offer(uuid) to authenticated;

create or replace function public.cancel_reservation(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_item public.items%rowtype;
  reserved_conv_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_not_blocked() then
    raise exception 'This account has been blocked.';
  end if;

  select * into target_item from public.items where id = p_item_id for update;
  if not found then
    raise exception 'Item not found.';
  end if;

  if target_item.status <> 'reserved' then
    raise exception 'This item is not reserved.';
  end if;

  if uid not in (target_item.owner_id, target_item.reserved_for) then
    raise exception 'Only the owner or reserved student can cancel.';
  end if;

  select id into reserved_conv_id
  from public.conversations
  where item_id = target_item.id
    and seeker_id = target_item.reserved_for;

  update public.items
  set
    status = 'available',
    reserved_for = null,
    final_price = null
  where id = target_item.id;

  if reserved_conv_id is not null then
    insert into public.messages (conversation_id, sender_id, kind, body)
    values (reserved_conv_id, null, 'system', 'Reservation cancelled. Item is available again.');
  end if;

  insert into public.messages (conversation_id, sender_id, kind, body)
  select c.id, null, 'system', 'This item is available again.'
  from public.conversations c
  where c.item_id = target_item.id
    and (reserved_conv_id is null or c.id <> reserved_conv_id);
end;
$$;

grant execute on function public.cancel_reservation(uuid) to authenticated;

create or replace function public.mark_taken(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_item public.items%rowtype;
  reserved_conv_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_not_blocked() then
    raise exception 'This account has been blocked.';
  end if;

  select * into target_item from public.items where id = p_item_id for update;
  if not found then
    raise exception 'Item not found.';
  end if;

  if target_item.owner_id <> uid then
    raise exception 'Only the owner can mark this item as taken.';
  end if;

  if target_item.status <> 'reserved' or target_item.reserved_for is null then
    raise exception 'Item must be reserved before marking as taken.';
  end if;

  update public.items
  set
    status = 'taken',
    taken_by = target_item.reserved_for,
    taken_at = now()
  where id = target_item.id;

  select id into reserved_conv_id
  from public.conversations
  where item_id = target_item.id
    and seeker_id = target_item.reserved_for;

  if reserved_conv_id is not null then
    insert into public.messages (conversation_id, sender_id, kind, body)
    values (reserved_conv_id, null, 'system', 'Handover complete. Marked as taken.');
  end if;
end;
$$;

grant execute on function public.mark_taken(uuid) to authenticated;

-- Enable realtime on offers and items updates for live chat state
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'offers'
  ) then
    alter publication supabase_realtime add table public.offers;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'items'
  ) then
    alter publication supabase_realtime add table public.items;
  end if;
end $$;
