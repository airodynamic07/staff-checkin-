-- Trigger functions are only run by their triggers, never through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
-- is_manager is for signed-in users only.
revoke execute on function public.is_manager() from public, anon;
grant execute on function public.is_manager() to authenticated;
