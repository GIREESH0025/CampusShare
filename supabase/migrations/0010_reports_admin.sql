-- Phase 8: Reports (with 50-message chat snapshot) and Admin RPCs

create or replace function public.submit_report(
  p_target_type text,
  p_target_id uuid,
  p_reason text,
  p_details text default '',
  p_conversation_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean_reason text := trim(coalesce(p_reason, ''));
  clean_details text := left(trim(coalesce(p_details, '')), 1000);
  conv public.conversations%rowtype;
  snapshot jsonb := null;
  new_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first.';
  end if;

  if not public.is_not_blocked() then
    raise exception 'This account has been blocked.';
  end if;

  if p_target_type not in ('item', 'user', 'wanted') then
    raise exception 'Invalid report target.';
  end if;

  if char_length(clean_reason) < 2 or char_length(clean_reason) > 120 then
    raise exception 'Select a valid reason.';
  end if;

  if p_target_type = 'user' and p_target_id = uid then
    raise exception 'You cannot report yourself.';
  end if;

  if p_target_type = 'item' and not exists (select 1 from public.items where id = p_target_id) then
    raise exception 'Listing not found.';
  elsif p_target_type = 'user' and not exists (select 1 from public.profiles where id = p_target_id) then
    raise exception 'User not found.';
  elsif p_target_type = 'wanted' and not exists (select 1 from public.wanted_posts where id = p_target_id) then
    raise exception 'Wanted post not found.';
  end if;

  if p_conversation_id is not null then
    select * into conv from public.conversations where id = p_conversation_id;
    if not found or uid not in (conv.owner_id, conv.seeker_id) then
      raise exception 'Conversation not found.';
    end if;

    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'sender_id', m.sender_id,
          'kind', m.kind,
          'body', m.body,
          'created_at', m.created_at
        )
        order by m.created_at asc
      ),
      '[]'::jsonb
    )
    into snapshot
    from (
      select id, sender_id, kind, body, created_at
      from public.messages
      where conversation_id = p_conversation_id
      order by created_at desc
      limit 50
    ) m;
  end if;

  insert into public.reports (
    reporter_id, target_type, target_id, reason, details, conversation_snapshot
  )
  values (
    uid, p_target_type, p_target_id, clean_reason, clean_details, snapshot
  )
  returning id into new_id;

  return new_id;
end;
$$;

grant execute on function public.submit_report(text, uuid, text, text, uuid) to authenticated;

-- Admin stats
create or replace function public.admin_get_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  students_count integer;
  listings_count integer;
  deals_count integer;
  free_count integer;
  value_total bigint;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  select count(*)::integer into students_count from public.profiles;
  select count(*)::integer into listings_count from public.items where status <> 'removed';
  select count(*)::integer into deals_count from public.items where status = 'taken';
  select count(*)::integer into free_count from public.items where status = 'taken' and listing_type = 'free';
  select coalesce(sum(coalesce(final_price, price, 0)), 0)::bigint
  into value_total
  from public.items
  where status = 'taken' and listing_type = 'sell';

  return jsonb_build_object(
    'students', students_count,
    'listings', listings_count,
    'deals_completed', deals_count,
    'free_items_given', free_count,
    'total_value_traded', value_total
  );
end;
$$;

grant execute on function public.admin_get_stats() to authenticated;

create or replace function public.admin_dismiss_report(
  p_report_id uuid,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rep public.reports%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  select * into rep from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'Report not found.';
  end if;

  update public.reports
  set
    status = 'dismissed',
    admin_note = left(trim(coalesce(p_note, '')), 500),
    resolved_by = uid
  where id = p_report_id;

  insert into public.notifications (user_id, type, data)
  values (
    rep.reporter_id,
    'report_outcome',
    jsonb_build_object('report_id', rep.id, 'outcome', 'Your report was reviewed and dismissed.')
  );
end;
$$;

grant execute on function public.admin_dismiss_report(uuid, text) to authenticated;

create or replace function public.admin_remove_item(
  p_item_id uuid,
  p_report_id uuid default null,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_item public.items%rowtype;
  rep public.reports%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  perform set_config('campusshare.trusted_rpc', 'on', true);

  select * into target_item from public.items where id = p_item_id for update;
  if not found then
    raise exception 'Item not found.';
  end if;

  update public.items
  set status = 'removed', reserved_for = null
  where id = p_item_id;

  insert into public.notifications (user_id, type, data)
  values (
    target_item.owner_id,
    'report_outcome',
    jsonb_build_object('item_id', target_item.id, 'outcome', 'Your listing "' || target_item.title || '" was removed by an admin.')
  );

  if p_report_id is not null then
    select * into rep from public.reports where id = p_report_id for update;
    if found then
      update public.reports
      set
        status = 'actioned',
        admin_note = left(trim(coalesce(p_note, '')), 500),
        resolved_by = uid
      where id = p_report_id;

      insert into public.notifications (user_id, type, data)
      values (
        rep.reporter_id,
        'report_outcome',
        jsonb_build_object('report_id', rep.id, 'outcome', 'Your report was reviewed: the listing was removed.')
      );
    end if;
  end if;
end;
$$;

grant execute on function public.admin_remove_item(uuid, uuid, text) to authenticated;

create or replace function public.admin_warn_user(
  p_user_id uuid,
  p_report_id uuid default null,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean_note text := left(trim(coalesce(p_note, '')), 500);
  rep public.reports%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'User not found.';
  end if;

  insert into public.notifications (user_id, type, data)
  values (
    p_user_id,
    'report_outcome',
    jsonb_build_object(
      'outcome',
      coalesce(nullif(clean_note, ''), 'Admin warning: please follow CampusShare rules.')
    )
  );

  if p_report_id is not null then
    select * into rep from public.reports where id = p_report_id for update;
    if found then
      update public.reports
      set
        status = 'actioned',
        admin_note = clean_note,
        resolved_by = uid
      where id = p_report_id;

      insert into public.notifications (user_id, type, data)
      values (
        rep.reporter_id,
        'report_outcome',
        jsonb_build_object('report_id', rep.id, 'outcome', 'Your report was reviewed: a warning was sent.')
      );
    end if;
  end if;
end;
$$;

grant execute on function public.admin_warn_user(uuid, uuid, text) to authenticated;

create or replace function public.admin_block_user(
  p_user_id uuid,
  p_blocked boolean default true,
  p_report_id uuid default null,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean_note text := left(trim(coalesce(p_note, '')), 500);
  rep public.reports%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required.';
  end if;

  if p_user_id = uid then
    raise exception 'You cannot block your own account.';
  end if;

  perform set_config('campusshare.trusted_rpc', 'on', true);

  update public.profiles
  set is_blocked = p_blocked
  where id = p_user_id;

  if not found then
    raise exception 'User not found.';
  end if;

  if p_blocked then
    update public.items
    set status = 'removed', reserved_for = null
    where owner_id = p_user_id
      and status in ('available', 'reserved');
  end if;

  if p_report_id is not null then
    select * into rep from public.reports where id = p_report_id for update;
    if found then
      update public.reports
      set
        status = 'actioned',
        admin_note = clean_note,
        resolved_by = uid
      where id = p_report_id;

      insert into public.notifications (user_id, type, data)
      values (
        rep.reporter_id,
        'report_outcome',
        jsonb_build_object('report_id', rep.id, 'outcome', 'Your report was reviewed: the user has been blocked.')
      );
    end if;
  end if;
end;
$$;

grant execute on function public.admin_block_user(uuid, boolean, uuid, text) to authenticated;
