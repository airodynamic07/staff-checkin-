-- Push notifications to managers' phones on every check-in and check-out.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
create policy push_own_select on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy push_own_insert on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy push_own_update on public.push_subscriptions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy push_own_delete on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

-- Where to send events. Not exposed through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.settings (key text primary key, value text not null);

create extension if not exists pg_net;

-- Calls the notify Edge Function for a scanned check-in or check-out.
-- Automatic closes (switched project, end of day) send nothing.
create function private.notify_visit() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare
  v_event text;
  v_url text;
  v_secret text;
begin
  if tg_op = 'INSERT' then
    v_event := 'in';
  elsif old.check_out_at is null and new.check_out_at is not null and new.auto_closed is null then
    v_event := 'out';
  else
    return new;
  end if;
  select value into v_url from private.settings where key = 'notify_url';
  select value into v_secret from private.settings where key = 'notify_secret';
  if v_url is null or v_secret is null then return new; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    body := jsonb_build_object('visit_id', new.id, 'event', v_event)
  );
  return new;
end $$;

create trigger visits_notify_insert after insert on public.visits
  for each row execute function private.notify_visit();
create trigger visits_notify_update after update of check_out_at on public.visits
  for each row execute function private.notify_visit();

-- The notify URL and shared secret are inserted per project, outside migrations:
--   insert into private.settings values
--     ('notify_url', 'https://<project-ref>.supabase.co/functions/v1/notify'),
--     ('notify_secret', '<same value as the NOTIFY_SECRET function secret>');
