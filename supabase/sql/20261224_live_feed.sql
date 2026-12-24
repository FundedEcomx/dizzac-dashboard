-- =====================================================================
-- Live feed: events table, row-level security, retention, scheduler
-- Project: dizac-life (zyvunguuskhygeopuaog)
-- Run ONCE in the Supabase SQL Editor, AFTER the Edge Function is deployed
-- and its secrets are set (the cron job calls the function).
--
-- This file contains NO database/service key and NO owner user id.
--   Vault:              live_feed_shared_secret  (random value, scheduler -> function)
--   Edge Function sec:  LIVE_FEED_SHARED_SECRET  (same random value)
--                      LIVE_FEED_OWNER_ID        (your user UUID)
--
-- The scheduler sends only the random shared secret in the
-- X-Live-Feed-Token header and a body with no identity in it. The function
-- compares that header, rejects any request without it, and reads the owner
-- id from its own secret. It uses only the database key Supabase injects
-- into it. verify_jwt must be OFF (function Settings), otherwise the
-- platform rejects the request before this code runs.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Table
-- ---------------------------------------------------------------------
create table if not exists public.live_feed_events (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now(),
  event_type    text not null check (event_type in ('news', 'price', 'system')),
  headline      text not null check (char_length(headline) between 1 and 300),
  summary       text,
  link          text,
  socials       jsonb not null default '[]'::jsonb,
  source        text not null,
  -- Unique key: the same source + external id can never be inserted twice.
  external_id   text not null check (char_length(external_id) between 1 and 300),
  published_at  timestamptz,
  meta          jsonb not null default '{}'::jsonb,
  constraint live_feed_events_dedupe unique (source, external_id)
);

create index if not exists live_feed_events_user_created_idx
  on public.live_feed_events (user_id, created_at desc);

create index if not exists live_feed_events_created_at_idx
  on public.live_feed_events (created_at desc);

-- ---------------------------------------------------------------------
-- 2. Row level security
--    select: signed-in owner only.
--    write:  no policies for anon or authenticated, and writes are revoked.
--    The Edge Function uses the secret key Supabase injects, which bypasses
--    RLS by design. No key is stored in this file.
-- ---------------------------------------------------------------------
alter table public.live_feed_events enable row level security;

drop policy if exists live_feed_events_select_own on public.live_feed_events;
create policy live_feed_events_select_own
  on public.live_feed_events
  for select
  to authenticated
  using ((user_id) = (auth.uid()));

revoke all on public.live_feed_events from anon;
revoke insert, update, delete on public.live_feed_events from authenticated;
grant select on public.live_feed_events to authenticated;

-- ---------------------------------------------------------------------
-- 3. Retention: delete rows older than 30 days
-- ---------------------------------------------------------------------
create or replace function public.purge_live_feed_events()
returns integer
language plpgsql
as $$
declare
  deleted integer;
begin
  delete from public.live_feed_events
  where created_at < now() - interval '30 days';
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Two scheduled jobs
--    a) every 15 minutes: fetch, sending only the random shared secret
--       in X-Live-Feed-Token and no owner id in the body.
--    b) daily 03:30: delete rows older than 30 days.
--    The service key and owner id are not read from Vault here.
-- ---------------------------------------------------------------------
select cron.schedule(
  'live-feed-fetch-15min',
  '*/15 * * * *',
  $cron$
  select net.http_post(
    url := 'https://zyvunguuskhygeopuaog.supabase.co/functions/v1/live-feed-fetch',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Live-Feed-Token', (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'live_feed_shared_secret'
      )
    ),
    body := jsonb_build_object('reason', 'cron')
  );
  $cron$
);

select cron.schedule(
  'live-feed-purge-30d',
  '30 3 * * *',
  $cron$select public.purge_live_feed_events();$cron$
);

commit;

-- Already run on 2026-12-24 (setup executed by Dylan):
grant select, insert, delete on public.live_feed_events to service_role;
revoke truncate, references, trigger on public.live_feed_events from authenticated;
revoke execute on function public.purge_live_feed_events() from public, anon, authenticated;