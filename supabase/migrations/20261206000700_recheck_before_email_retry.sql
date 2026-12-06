create function public.recheck_notification_job(job_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select j.status = 'sending' and j.replaced_by is null and private.job_still_true(j) from public.notification_jobs j where j.id = job_id), false)
$$;
grant execute on function public.recheck_notification_job(uuid) to service_role;
