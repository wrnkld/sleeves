alter table public.email_settings add column lease_id uuid, add column lease_until timestamptz;
alter table public.email_settings alter column broadcast_ttl_minutes set default 1380;
update public.email_settings set broadcast_ttl_minutes=1380;
alter table public.email_queue add column rendered_payload jsonb;
create index email_events_resend_id_idx on public.email_events ((detail->>'resendId')) where provider_event_id is not null;

create function public.email_acquire_lease(p_lease_id uuid) returns boolean language plpgsql security definer set search_path=public as $$
begin
 update email_settings set lease_id=p_lease_id, lease_until=now()+interval '70 seconds' where id=true and (lease_until is null or lease_until<now());
 return found;
end; $$;
create function public.email_release_lease(p_lease_id uuid) returns void language sql security definer set search_path=public as $$
 update email_settings set lease_id=null, lease_until=null where id=true and lease_id=p_lease_id;
$$;

create function public.enqueue_password_reset(p_user_id uuid, p_email text, p_key text, p_token text, p_reset_link text) returns boolean language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
 perform pg_advisory_xact_lock(hashtext('email-reset:'||p_user_id::text));
 if exists(select 1 from email_queue where idempotency_key=p_key) then return false; end if;
 insert into password_reset_tokens(user_id,token,expires_at) values(p_user_id,p_token,now()+interval '1 hour');
 insert into email_queue(idempotency_key,category,template,props,to_email,user_id)
 values(p_key,'transactional','password-reset',jsonb_build_object('resetLink',p_reset_link),lower(p_email),p_user_id) returning id into v_id;
 -- Keep historical queue logs, but cancel unsent older reset emails before invalidating their links.
 update email_queue set status='dead',last_error='superseded',props='{}',rendered_payload=null,locked_until=null where user_id=p_user_id and template='password-reset' and id<>v_id and status='pending';
 delete from password_reset_tokens where user_id=p_user_id and token<>p_token;
 insert into email_events(queue_id,event,detail) values(v_id,'queued','{"template":"password-reset"}');
 return true;
end; $$;

create function public.email_delivery_rank(p_status text) returns integer language sql immutable set search_path=public as $$
 select case p_status when 'sent' then 1 when 'delivery_delayed' then 2 when 'delivered' then 3 when 'opened' then 4 when 'clicked' then 5 when 'failed' then 6 when 'suppressed' then 6 when 'bounced' then 6 when 'complained' then 7 else 0 end;
$$;

create function public.email_transition(p_id uuid,p_patch jsonb,p_event text,p_detail jsonb) returns void language plpgsql security definer set search_path=public as $$
declare v_resend_id text; v_best text;
begin
 update email_queue set
 status=coalesce(p_patch->>'status',status),
 attempts=coalesce((p_patch->>'attempts')::integer,attempts),
 next_attempt_at=coalesce((p_patch->>'next_attempt_at')::timestamptz,next_attempt_at),
 locked_until=case when p_patch ? 'locked_until' then (p_patch->>'locked_until')::timestamptz else locked_until end,
 last_error=case when p_patch ? 'last_error' then p_patch->>'last_error' else last_error end,
 resend_id=coalesce(p_patch->>'resend_id',resend_id),
 sent_at=coalesce((p_patch->>'sent_at')::timestamptz,sent_at),
 delivery_status=case when email_delivery_rank(p_patch->>'delivery_status')>=email_delivery_rank(delivery_status) then coalesce(p_patch->>'delivery_status',delivery_status) else delivery_status end,
 delivery_updated_at=case when p_patch ? 'delivery_status' then now() else delivery_updated_at end,
 props=case when template='password-reset' and p_patch->>'status' in ('sent','dead','suppressed') then '{}' else props end,
 rendered_payload=case when p_patch->>'status' in ('sent','dead','suppressed') then null else rendered_payload end,
 updated_at=now() where id=p_id returning resend_id into v_resend_id;
 if not found then raise exception 'Email not found'; end if;
 insert into email_events(queue_id,event,detail) values(p_id,p_event,p_detail);
 if v_resend_id is not null then
   -- A provider webhook may arrive before the send response is saved.
   update email_events set queue_id=p_id where queue_id is null and detail->>'resendId'=v_resend_id;
   select event into v_best from email_events where queue_id=p_id and provider_event_id is not null order by email_delivery_rank(event) desc limit 1;
   update email_queue set delivery_status=v_best,delivery_updated_at=now() where id=p_id and email_delivery_rank(v_best)>email_delivery_rank(delivery_status);
 end if;
end; $$;

create function public.apply_email_webhook(p_event_id text,p_resend_id text,p_event text,p_detail jsonb,p_recipients text[],p_suppression text) returns boolean language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_log_id bigint; v_email text;
begin
 select id into v_id from email_queue where resend_id=p_resend_id limit 1 for update;
 insert into email_events(queue_id,event,provider_event_id,detail) values(v_id,p_event,p_event_id,p_detail) on conflict(provider_event_id) do nothing returning id into v_log_id;
 if v_log_id is null then return false; end if;
 if v_id is not null then
   update email_queue set delivery_status=p_event,delivery_updated_at=now() where id=v_id and email_delivery_rank(p_event)>0 and email_delivery_rank(p_event)>=email_delivery_rank(delivery_status);
 end if;
 if p_suppression in ('bounce','complaint') then
   foreach v_email in array p_recipients loop
     insert into email_suppressions(email,reason,source) values(lower(v_email),p_suppression,'resend:'||p_event)
     on conflict(email) do update set reason=case when email_suppressions.reason='complaint' then 'complaint' else excluded.reason end,source=excluded.source;
   end loop;
 end if;
 return true;
end; $$;
revoke all on function public.email_acquire_lease(uuid),public.email_release_lease(uuid),public.enqueue_password_reset(uuid,text,text,text,text),public.email_transition(uuid,jsonb,text,jsonb),public.apply_email_webhook(text,text,text,jsonb,text[],text),public.email_delivery_rank(text) from public,anon,authenticated;
grant execute on function public.email_acquire_lease(uuid),public.email_release_lease(uuid),public.enqueue_password_reset(uuid,text,text,text,text),public.email_transition(uuid,jsonb,text,jsonb),public.apply_email_webhook(text,text,text,jsonb,text[],text),public.email_delivery_rank(text) to service_role;