create function public.enqueue_email_job(p_key text,p_template text,p_category text,p_props jsonb,p_email text,p_user_id uuid default null) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
 insert into email_queue(idempotency_key,template,category,props,to_email,user_id) values(p_key,p_template,p_category,p_props,lower(p_email),p_user_id) on conflict(idempotency_key) do nothing returning id into v_id;
 if v_id is not null then insert into email_events(queue_id,event,detail) values(v_id,'queued',jsonb_build_object('template',p_template)); end if;
 return v_id;
end; $$;
revoke all on function public.enqueue_email_job(text,text,text,jsonb,text,uuid) from public,anon,authenticated;
grant execute on function public.enqueue_email_job(text,text,text,jsonb,text,uuid) to service_role;