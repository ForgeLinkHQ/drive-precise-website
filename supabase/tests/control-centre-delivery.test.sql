-- An enquiry reaches the Control Centre, or is retried until it does.
--
-- Until this, dispatch marked an event sent before posting it, so a Control
-- Centre that answered 500 (or was not configured yet) lost the enquiry: the
-- customer had a DP- reference and Drive Precise had no job.

BEGIN;

SET LOCAL app.settings.functions_url = 'https://functions.example.test';
SET LOCAL app.settings.service_role_key = 'service-key';

-- Every post gets the next request id, the way pg_net hands them out.
CREATE SEQUENCE harness_net_ids;
CREATE OR REPLACE FUNCTION net.http_post(
  url TEXT, body JSONB DEFAULT '{}', params JSONB DEFAULT '{}', headers JSONB DEFAULT '{}', timeout_milliseconds INT DEFAULT 5000
) RETURNS BIGINT LANGUAGE sql AS $$ SELECT nextval('harness_net_ids') $$;

DELETE FROM public.owner_alert_queue;
INSERT INTO public.owner_alert_queue (event, detail) VALUES
  ('new_enquiry', '{"reference": "DP-1001"}'),
  ('trade_enquiry', '{"reference": "TR-1"}');
UPDATE public.owner_alert_queue SET cc_synced_at = now() WHERE event = 'trade_enquiry';

SELECT public.dispatch_owner_alerts();
SELECT harness.ok(
  (SELECT cc_request_id IS NOT NULL AND cc_attempts = 1 FROM public.owner_alert_queue WHERE event = 'new_enquiry'),
  'an enquiry is posted to the Control Centre'
);
SELECT harness.ok(
  (SELECT sent_at IS NOT NULL FROM public.owner_alert_queue WHERE event = 'new_enquiry'),
  'the owner email leg still runs once'
);

-- The Control Centre answers 500.
INSERT INTO net._http_response (id, status_code) SELECT cc_request_id, 500 FROM public.owner_alert_queue WHERE event = 'new_enquiry';
SELECT public.dispatch_owner_alerts();
SELECT harness.ok(
  (SELECT cc_synced_at IS NULL AND cc_request_id IS NULL AND cc_last_error = 'HTTP 500' AND cc_next_attempt_at > now()
     FROM public.owner_alert_queue WHERE event = 'new_enquiry'),
  'a failed post is not marked delivered, and waits to be retried'
);
SELECT harness.eq(
  (SELECT count(*)::int FROM public.control_centre_backlog), 1,
  'and shows in the backlog'
);

-- The retry is due and succeeds.
UPDATE public.owner_alert_queue SET cc_next_attempt_at = now() - interval '1 second' WHERE event = 'new_enquiry';
SELECT public.dispatch_owner_alerts();
SELECT harness.eq(
  (SELECT cc_attempts FROM public.owner_alert_queue WHERE event = 'new_enquiry'), 2,
  'it is posted again'
);
INSERT INTO net._http_response (id, status_code) SELECT cc_request_id, 200 FROM public.owner_alert_queue WHERE event = 'new_enquiry';
SELECT public.dispatch_owner_alerts();
SELECT harness.ok(
  (SELECT cc_synced_at IS NOT NULL FROM public.owner_alert_queue WHERE event = 'new_enquiry'),
  'a 2xx marks it delivered'
);
SELECT harness.eq(
  (SELECT count(*)::int FROM public.control_centre_backlog), 0,
  'and the backlog is empty'
);

-- Nothing delivered is posted again.
SELECT public.dispatch_owner_alerts();
SELECT harness.eq(
  (SELECT cc_attempts FROM public.owner_alert_queue WHERE event = 'new_enquiry'), 2,
  'a delivered enquiry is never re-sent'
);

ROLLBACK;
