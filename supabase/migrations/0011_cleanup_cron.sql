-- Phase 9: Daily 7-day message cleanup (skipping reserved items) and 5 chats/hour limit

create extension if not exists pg_cron;

create or replace function public.cleanup_old_messages()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.messages m
  using public.conversations c
  left join public.items i on i.id = c.item_id
  where m.conversation_id = c.id
    and c.last_message_at < now() - interval '7 days'
    and (i.id is null or i.status <> 'reserved');

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

do $$
declare
  existing_job_id bigint;
begin
  select jobid into existing_job_id
  from cron.job
  where jobname = 'campusshare-cleanup-old-messages'
  limit 1;

  if existing_job_id is not null then
    perform cron.unschedule(existing_job_id);
  end if;

  perform cron.schedule(
    'campusshare-cleanup-old-messages',
    '0 3 * * *',
    'select public.cleanup_old_messages();'
  );
end $$;

-- Atomic table-level guard: max 5 new conversations per hour per seeker
create or replace function public.enforce_conversation_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.seeker_id::text));

  select count(*) into recent_count
  from public.conversations
  where seeker_id = new.seeker_id
    and created_at > now() - interval '1 hour';

  if recent_count >= 5 then
    raise exception 'Too many new chats. Try again in a little while.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_conversation_rate_limit on public.conversations;
create trigger trg_enforce_conversation_rate_limit
before insert on public.conversations
for each row execute function public.enforce_conversation_rate_limit();
