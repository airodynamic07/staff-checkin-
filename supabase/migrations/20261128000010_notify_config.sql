-- The notify function reads its keys (push keys, shared secret) from
-- private.settings through this function, which only the service role can call.
create function public.notify_config() returns jsonb
language sql stable security definer set search_path = private as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from private.settings
$$;
revoke execute on function public.notify_config() from public, anon, authenticated;
grant execute on function public.notify_config() to service_role;
