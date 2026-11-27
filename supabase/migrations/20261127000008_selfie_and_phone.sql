-- Stop "buddy punching": a selfie at each scan, and a flag when a person
-- scans from a phone other than their usual one, or one phone is used by two
-- people on the same day.

alter table public.profiles add column device_id text;

alter table public.visits
  add column in_photo text,
  add column out_photo text,
  add column in_device text,
  add column out_device text,
  add column device_flag text check (device_flag in ('new_phone', 'shared_phone'));

-- Flag for a scan from p_device by v_uid. The first phone a person uses
-- becomes their phone.
create function public.device_flag_for(v_uid uuid, p_device text) returns text
language plpgsql security definer set search_path = public as $$
declare v_known text;
begin
  if coalesce(p_device, '') = '' then return null; end if;
  select device_id into v_known from profiles where id = v_uid;
  if v_known is null then
    update profiles set device_id = p_device where id = v_uid;
  elsif v_known <> p_device then
    return 'new_phone';
  end if;
  if exists (
    select 1 from visits
    where user_id <> v_uid
      and (in_device = p_device or out_device = p_device)
      and check_in_at > now() - interval '16 hours'
  ) then
    return 'shared_phone';
  end if;
  return null;
end $$;
revoke execute on function public.device_flag_for(uuid, text) from public, anon, authenticated;

drop function public.scan_in(text, text, double precision, double precision, double precision);
create function public.scan_in(
  p_project_code text,
  p_task text,
  p_lat double precision,
  p_lng double precision,
  p_accuracy double precision,
  p_device text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_project public.projects;
  v_open public.visits;
  v_new public.visits;
  v_closed_id uuid;
begin
  if not exists (select 1 from profiles where id = v_uid and active) then
    raise exception using errcode = 'P0001', message = 'inactive_user';
  end if;

  select * into v_project from projects where code = p_project_code;
  if not found then
    raise exception using errcode = 'P0001', message = 'unknown_project';
  end if;
  if v_project.archived then
    raise exception using errcode = 'P0001', message = 'archived_project';
  end if;

  -- Serialize scans by the same user so a double tap cannot race.
  perform pg_advisory_xact_lock(hashtext(v_uid::text));

  select * into v_open from visits where user_id = v_uid and check_out_at is null;
  if found and v_open.project_id = v_project.id then
    return jsonb_build_object('status', 'already_in', 'visit', to_jsonb(v_open), 'closed_visit_id', null);
  end if;

  if coalesce(btrim(p_task), '') = '' then
    raise exception using errcode = 'P0001', message = 'empty_task';
  end if;

  if v_open.id is not null then
    update visits set check_out_at = greatest(now(), check_in_at + interval '1 second'), auto_closed = 'switched_project'
      where id = v_open.id;
    v_closed_id := v_open.id;
  end if;

  insert into visits (user_id, project_id, task, in_lat, in_lng, in_accuracy_m, in_device, device_flag)
  values (v_uid, v_project.id, btrim(p_task), p_lat, p_lng, p_accuracy, p_device, public.device_flag_for(v_uid, p_device))
  returning * into v_new;

  return jsonb_build_object('status', 'checked_in', 'visit', to_jsonb(v_new), 'closed_visit_id', v_closed_id);
end $$;

drop function public.scan_out(uuid, text, text, double precision, double precision, double precision);
create function public.scan_out(
  p_visit_id uuid,
  p_task text,
  p_work_done text,
  p_lat double precision,
  p_lng double precision,
  p_accuracy double precision,
  p_device text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_visit public.visits;
  v_flag text;
begin
  if not public.is_active_user() then
    raise exception using errcode = 'P0001', message = 'inactive_user';
  end if;
  select * into v_visit from visits where id = p_visit_id for update;
  if not found or v_visit.user_id is distinct from auth.uid() then
    raise exception using errcode = 'P0001', message = 'not_your_visit';
  end if;
  if v_visit.check_out_at is not null then
    raise exception using errcode = 'P0001', message = 'visit_not_open';
  end if;
  if coalesce(btrim(p_task), '') = '' then
    raise exception using errcode = 'P0001', message = 'empty_task';
  end if;

  v_flag := public.device_flag_for(auth.uid(), p_device);

  update visits set
    check_out_at = greatest(now(), check_in_at + interval '1 second'),
    task = btrim(p_task),
    work_done = nullif(btrim(p_work_done), ''),
    out_lat = p_lat,
    out_lng = p_lng,
    out_accuracy_m = p_accuracy,
    out_device = p_device,
    device_flag = coalesce(device_flag, v_flag)
  where id = p_visit_id
  returning * into v_visit;

  return to_jsonb(v_visit);
end $$;

revoke execute on function public.scan_in(text, text, double precision, double precision, double precision, text) from public, anon;
revoke execute on function public.scan_out(uuid, text, text, double precision, double precision, double precision, text) from public, anon;
grant execute on function public.scan_in(text, text, double precision, double precision, double precision, text) to authenticated;
grant execute on function public.scan_out(uuid, text, text, double precision, double precision, double precision, text) to authenticated;

-- Attach the selfie taken at check-in ('in') or check-out ('out'). Only the
-- visit's owner, only within 15 minutes of that scan, and only a file in
-- their own folder.
create function public.set_visit_photo(p_visit_id uuid, p_which text, p_path text) returns void
language plpgsql security definer set search_path = public as $$
declare v_visit public.visits;
begin
  select * into v_visit from visits where id = p_visit_id for update;
  if not found or v_visit.user_id is distinct from auth.uid() then
    raise exception using errcode = 'P0001', message = 'not_your_visit';
  end if;
  if p_path is null or split_part(p_path, '/', 1) <> auth.uid()::text then
    raise exception using errcode = 'P0001', message = 'bad_request';
  end if;
  if p_which = 'in' and v_visit.check_in_at > now() - interval '15 minutes' then
    update visits set in_photo = p_path where id = p_visit_id;
  elsif p_which = 'out' and v_visit.check_out_at > now() - interval '15 minutes' then
    update visits set out_photo = p_path where id = p_visit_id;
  else
    raise exception using errcode = 'P0001', message = 'bad_request';
  end if;
end $$;
revoke execute on function public.set_visit_photo(uuid, text, text) from public, anon;
grant execute on function public.set_visit_photo(uuid, text, text) to authenticated;

-- Manager: forget a person's phone (e.g. they got a new one); the next phone
-- they scan with becomes theirs.
create function public.reset_device(p_user_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then
    raise exception using errcode = 'P0001', message = 'not_manager';
  end if;
  update profiles set device_id = null where id = p_user_id;
end $$;
revoke execute on function public.reset_device(uuid) from public, anon;
grant execute on function public.reset_device(uuid) to authenticated;

-- Private photo bucket: <user id>/<file>. Staff upload to their own folder;
-- staff read their own photos, managers read all.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('selfies', 'selfies', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create policy selfies_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'selfies' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active_user());
create policy selfies_read on storage.objects for select to authenticated
  using (bucket_id = 'selfies' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_manager()));
