-- An enquiry reaches the Control Centre, or keeps trying until it does.
--
-- dispatch_owner_alerts marked each event sent *before* the two fire-and-forget
-- posts, so when the Control Centre answered 500, or was not configured yet,
-- the enquiry was gone: the customer had a DP- reference and Drive Precise had
-- no job. The owner's email leg keeps its own sent_at; the Control Centre leg
-- now has its own delivery state, settled only by a 2xx that pg_net recorded.

alter table public.owner_alert_queue
  add column if not exists cc_request_id bigint,
  add column if not exists cc_synced_at timestamptz,
  add column if not exists cc_attempts integer not null default 0,
  add column if not exists cc_last_error text,
  add column if not exists cc_next_attempt_at timestamptz not null default now();

-- Events the Control Centre does not consume never wait on it.
update public.owner_alert_queue
   set cc_synced_at = coalesce(sent_at, now())
 where event not in ('new_enquiry', 'quote_accepted') and cc_synced_at is null;

create index if not exists owner_alert_queue_cc_pending_idx
  on public.owner_alert_queue (cc_next_attempt_at)
  where cc_synced_at is null;

create or replace function public.dispatch_owner_alerts()
returns int
language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_url text := current_setting('app.settings.functions_url', true);
  v_key text := current_setting('app.settings.service_role_key', true);
  v_count int := 0;
  v_response record;
begin
  if v_url is null or v_key is null then
    raise warning 'dispatch_owner_alerts: functions_url or service_role_key unset';
    return 0;
  end if;

  -- 1. The owner's email: once, as before.
  for r in
    select id, event, detail from public.owner_alert_queue
     where sent_at is null order by created_at limit 50
  loop
    update public.owner_alert_queue set sent_at = now() where id = r.id;
    perform net.http_post(
      url := v_url || '/notify-owner',
      headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
      body := jsonb_build_object('event', r.event, 'detail', r.detail)
    );
    v_count := v_count + 1;
  end loop;

  -- 2. Settle the Control Centre posts pg_net has answered since the last run.
  for r in
    select q.id, q.cc_request_id, q.cc_attempts from public.owner_alert_queue q
     where q.cc_synced_at is null and q.cc_request_id is not null
  loop
    select status_code, timed_out, error_msg into v_response
      from net._http_response where id = r.cc_request_id;
    if not found then
      continue;  -- still in flight
    end if;
    if v_response.status_code between 200 and 299 then
      update public.owner_alert_queue
         set cc_synced_at = now(), cc_request_id = null, cc_last_error = null
       where id = r.id;
    else
      update public.owner_alert_queue
         set cc_request_id = null,
             cc_last_error = coalesce(v_response.error_msg, 'HTTP ' || coalesce(v_response.status_code::text, 'timeout')),
             -- 1, 2, 4 … minutes, capped at six hours: an outage is waited out, not abandoned.
             cc_next_attempt_at = now() + least(interval '6 hours', interval '1 minute' * power(2, least(r.cc_attempts, 9)))
       where id = r.id;
    end if;
  end loop;

  -- 3. Post what is due, oldest first, so an enquiry goes before its acceptance.
  for r in
    select id, event, detail from public.owner_alert_queue
     where cc_synced_at is null and cc_request_id is null
       and event in ('new_enquiry', 'quote_accepted')
       and cc_next_attempt_at <= now()
     order by created_at limit 50
  loop
    update public.owner_alert_queue
       set cc_attempts = cc_attempts + 1,
           cc_request_id = net.http_post(
             url := v_url || '/sync-control-centre',
             headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
             -- The queue id travels as the event id, so a retry the Control Centre already took is recognised there.
             body := jsonb_build_object('event', r.event, 'event_id', r.id, 'detail', r.detail)
           )
     where id = r.id;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public.dispatch_owner_alerts() from public, anon, authenticated;
grant execute on function public.dispatch_owner_alerts() to service_role;

-- What has not reached the Control Centre, for the admin page and for anyone
-- asking why a job is missing.
create or replace view public.control_centre_backlog
with (security_invoker = true) as
select id, event, detail ->> 'reference' as reference, created_at, cc_attempts, cc_last_error, cc_next_attempt_at
  from public.owner_alert_queue
 where cc_synced_at is null and event in ('new_enquiry', 'quote_accepted');

revoke all on public.control_centre_backlog from anon, authenticated;
