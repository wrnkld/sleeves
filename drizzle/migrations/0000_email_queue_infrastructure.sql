-- lovable-cron-fallback-reviewed: queue retry processor, scheduled on enqueue and unscheduled once the queue drains; zero runs while idle
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- settings (single row)
create table public.email_settings (
  id boolean primary key default true check (id),
  worker_url text not null,
  worker_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  paused_until timestamptz,
  send_delay_ms integer not null default 600,
  max_attempts integer not null default 5,
  transactional_ttl_minutes integer not null default 60,
  broadcast_ttl_minutes integer not null default 2880,
  updated_at timestamptz not null default now()
);
grant all on public.email_settings to service_role;
alter table public.email_settings enable row level security;
insert into public.email_settings (worker_url)
values ('https://gxfyocrbevpevjisesio.supabase.co/functions/v1/email-worker');

-- broadcasts
create table public.email_broadcasts (
  id text primary key,
  subject text not null,
  html text not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
grant all on public.email_broadcasts to service_role;
alter table public.email_broadcasts enable row level security;

-- queue
create table public.email_queue (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  category text not null check (category in ('transactional', 'broadcast')),
  template text not null,
  props jsonb not null default '{}'::jsonb,
  to_email text not null,
  user_id uuid,
  subject text,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'dead', 'suppressed')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  locked_until timestamptz,
  resend_id text,
  last_error text,
  delivery_status text,
  delivery_updated_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index email_queue_due_idx on public.email_queue (next_attempt_at) where status in ('pending', 'sending');
create index email_queue_resend_id_idx on public.email_queue (resend_id);
create index email_queue_to_email_idx on public.email_queue (to_email, created_at desc);
create index email_queue_status_idx on public.email_queue (status, created_at desc);
grant all on public.email_queue to service_role;
alter table public.email_queue enable row level security;

-- event log
create table public.email_events (
  id bigint generated always as identity primary key,
  queue_id uuid references public.email_queue(id) on delete cascade,
  event text not null,
  detail jsonb not null default '{}'::jsonb,
  provider_event_id text unique,
  created_at timestamptz not null default now()
);
create index email_events_queue_id_idx on public.email_events (queue_id, created_at);
grant all on public.email_events to service_role;
grant usage, select on sequence public.email_events_id_seq to service_role;
alter table public.email_events enable row level security;

-- suppression list
create table public.email_suppressions (
  email text primary key check (email = lower(email)),
  reason text not null check (reason in ('bounce', 'complaint', 'unsubscribe')),
  source text,
  created_at timestamptz not null default now()
);
grant all on public.email_suppressions to service_role;
alter table public.email_suppressions enable row level security;

-- unsubscribe links
create table public.email_unsubscribe_links (
  email text primary key check (email = lower(email)),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
grant all on public.email_unsubscribe_links to service_role;
alter table public.email_unsubscribe_links enable row level security;

-- claim the next due email (safe with concurrent workers)
create function public.claim_email_jobs(p_limit integer default 1)
returns setof public.email_queue
language sql
security definer
set search_path = public
as $$
  update public.email_queue q
  set status = 'sending',
      attempts = q.attempts + 1,
      locked_until = now() + interval '2 minutes',
      updated_at = now()
  where q.id in (
    select id from public.email_queue
    where (status = 'pending' and next_attempt_at <= now())
       or (status = 'sending' and locked_until < now())
    order by next_attempt_at
    limit greatest(p_limit, 1)
    for update skip locked
  )
  returning q.*;
$$;
revoke execute on function public.claim_email_jobs(integer) from public, anon, authenticated;
grant execute on function public.claim_email_jobs(integer) to service_role;

-- look up an account by email without paging through every user
create function public.get_auth_user_by_email(p_email text)
returns table (id uuid, email text, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.email::text, u.created_at
  from auth.users u
  where lower(u.email) = lower(p_email)
  limit 1;
$$;
revoke execute on function public.get_auth_user_by_email(text) from public, anon, authenticated;
grant execute on function public.get_auth_user_by_email(text) to service_role;

-- queue one announcement for every (or selected) account, skipping suppressed addresses and duplicates
create function public.enqueue_broadcast(p_broadcast_id text, p_user_ids uuid[] default null)
returns table (recipients integer, queued integer, suppressed integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipients integer;
  v_suppressed integer;
  v_queued integer;
begin
  if not exists (select 1 from public.email_broadcasts where id = p_broadcast_id) then
    raise exception 'Unknown broadcast %', p_broadcast_id;
  end if;

  select count(*) into v_recipients
  from auth.users u
  where u.email is not null and (p_user_ids is null or u.id = any (p_user_ids));

  select count(*) into v_suppressed
  from auth.users u
  join public.email_suppressions s on s.email = lower(u.email)
  where u.email is not null and (p_user_ids is null or u.id = any (p_user_ids));

  with ins as (
    insert into public.email_queue (idempotency_key, category, template, props, to_email, user_id)
    select 'broadcast:' || p_broadcast_id || ':' || u.id,
           'broadcast', 'broadcast',
           jsonb_build_object('broadcastId', p_broadcast_id),
           lower(u.email), u.id
    from auth.users u
    where u.email is not null
      and (p_user_ids is null or u.id = any (p_user_ids))
      and not exists (select 1 from public.email_suppressions s where s.email = lower(u.email))
    on conflict (idempotency_key) do nothing
    returning id
  ), logged as (
    insert into public.email_events (queue_id, event, detail)
    select id, 'queued', jsonb_build_object('broadcastId', p_broadcast_id) from ins
    returning 1
  )
  select count(*) into v_queued from logged;

  return query select v_recipients, v_queued, v_suppressed;
end;
$$;
revoke execute on function public.enqueue_broadcast(text, uuid[]) from public, anon, authenticated;
grant execute on function public.enqueue_broadcast(text, uuid[]) to service_role;

-- start the once-a-minute sender when something is queued
create function public.email_queue_wake()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform pg_advisory_xact_lock(hashtext('sleeves_email_worker'));
    if not exists (select 1 from cron.job where jobname = 'sleeves-email-worker') then
      perform cron.schedule(
        'sleeves-email-worker',
        '* * * * *',
        $job$
        select net.http_post(
          url := s.worker_url,
          headers := jsonb_build_object('Content-Type', 'application/json', 'x-email-worker-token', s.worker_token),
          body := '{}'::jsonb,
          timeout_milliseconds := 5000
        ) from public.email_settings s
        $job$
      );
    end if;
  exception when others then
    raise warning 'email_queue_wake failed: %', sqlerrm;
  end;
  return null;
end;
$$;
revoke execute on function public.email_queue_wake() from public, anon, authenticated;

create trigger email_queue_wake_on_insert
after insert on public.email_queue
for each statement execute function public.email_queue_wake();

-- stop the sender when nothing is waiting
create function public.email_queue_sleep()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('sleeves_email_worker'));
  if exists (select 1 from public.email_queue where status in ('pending', 'sending')) then
    return false;
  end if;
  if exists (select 1 from cron.job where jobname = 'sleeves-email-worker') then
    perform cron.unschedule('sleeves-email-worker');
  end if;
  return true;
end;
$$;
revoke execute on function public.email_queue_sleep() from public, anon, authenticated;
grant execute on function public.email_queue_sleep() to service_role;