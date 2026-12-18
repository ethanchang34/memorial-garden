CREATE OR REPLACE FUNCTION private.send_alerts()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  pending record;
  response record;
  api_key text;
  recipient text;
  site text;
  report_rows jsonb;
  request_rows jsonb;
  item jsonb;
  used bigint;
  cap bigint;
  warn bigint;
  alerted bigint;
  level_now integer;
  storage_alert boolean;
  lines text[] := '{}';
  parts text[] := '{}';
  email_subject text;
  send_request_id bigint;
  report_count integer;
  request_count integer;
begin
  for pending in
    select * from private.alert_sends where settled_at is null order by id
  loop
    select r.status_code, r.error_msg into response
    from net._http_response r where r.id = pending.request_id;
    if found then
      update private.alert_sends
      set settled_at = now(), status_code = response.status_code, error = response.error_msg
      where id = pending.id;
      continue when response.status_code between 200 and 299;
    elsif pending.created_at > now() - interval '30 minutes' then
      continue;
    else
      update private.alert_sends set settled_at = now(), error = 'No response'
      where id = pending.id;
    end if;
    update public.reports set alerted_at = null where id = any(pending.report_ids);
    update public.support_requests set alerted_at = null where id = any(pending.support_ids);
    if pending.storage_level is not null then
      update public.app_settings
      set value = least(value, pending.previous_storage_level), updated_at = now()
      where key = 'storage_alerted_level';
    end if;
  end loop;

  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key';
  select decrypted_secret into recipient from vault.decrypted_secrets where name = 'alert_email';
  if coalesce(api_key, '') = '' or coalesce(recipient, '') = '' then
    return 'Not set up: add resend_api_key and alert_email to Vault';
  end if;
  site := rtrim(coalesce(
    (select decrypted_secret from vault.decrypted_secrets where name = 'site_url'),
    'https://memorial-garden-2ub.pages.dev'
  ), '/');

  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') into report_rows
  from (
    select r.id, r.target_type, r.reason, r.details, r.created_at,
           left(coalesce(n.body, p.caption), 300) as excerpt,
           m.full_name as memorial, m.slug
    from public.reports r
    left join public.notes n on r.target_type = 'note' and n.id = r.target_id
    left join public.memorial_photos p on r.target_type = 'photo' and p.id = r.target_id
    left join public.voice_memos v on r.target_type = 'voice_memo' and v.id = r.target_id
    left join public.memorials m on m.id = coalesce(n.memorial_id, p.memorial_id, v.memorial_id)
    where r.alerted_at is null
    order by r.created_at
    limit 50
  ) x;

  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at), '[]') into request_rows
  from (
    select id, email, category, subject, left(message, 2000) as message, memorial_link, created_at
    from public.support_requests
    where alerted_at is null
    order by created_at
    limit 50
  ) s;

  used := public.storage_used_bytes();
  select value into cap from public.app_settings where key = 'storage_cap_bytes';
  select value into warn from public.app_settings where key = 'storage_warn_bytes';
  select value into alerted from public.app_settings where key = 'storage_alerted_level';
  level_now := case when used >= cap then 2 when used >= warn then 1 else 0 end;
  storage_alert := level_now > alerted;
  if level_now < alerted then
    update public.app_settings set value = level_now, updated_at = now()
    where key = 'storage_alerted_level';
  end if;

  report_count := jsonb_array_length(report_rows);
  request_count := jsonb_array_length(request_rows);
  if report_count = 0 and request_count = 0 and not storage_alert then
    return 'Nothing new';
  end if;

  if storage_alert then
    lines := lines || case when level_now = 2
      then format('Photo and memo uploads are paused: storage is full at %s GB of the %s GB limit.',
                  to_char(used / 1e9, 'FM999990.00'), to_char(cap / 1e9, 'FM999990.00'))
      else format('Storage is getting full: %s GB of the %s GB limit.',
                  to_char(used / 1e9, 'FM999990.00'), to_char(cap / 1e9, 'FM999990.00'))
    end;
    lines := lines || format(
      'Raise the limit or see what''s using space at %s/admin/reports. Cloudflare R2 is free up to 10 GB, then about $0.015 per GB each month.',
      site);
    lines := lines || ''::text;
    parts := parts || case when level_now = 2 then 'storage is full' else 'storage warning' end;
  end if;

  if report_count > 0 then
    lines := lines || format('%s new report%s — review at %s/admin/reports',
                             report_count, case when report_count = 1 then '' else 's' end, site);
    lines := lines || ''::text;
    for item in select * from jsonb_array_elements(report_rows) loop
      lines := lines || format('• %s on a %s%s', item->>'reason',
        case item->>'target_type' when 'voice_memo' then 'voice memo' else item->>'target_type' end,
        case when item->>'memorial' is not null
          then format(' in %s’s garden (%s/m/%s)', item->>'memorial', site, item->>'slug')
          else '' end);
      if item->>'excerpt' is not null then
        lines := lines || format('  %s: “%s”',
          case item->>'target_type' when 'note' then 'Note' else 'Caption' end, item->>'excerpt');
      end if;
      if item->>'details' is not null then
        lines := lines || format('  Details: %s', item->>'details');
      end if;
      lines := lines || ''::text;
    end loop;
    parts := parts || format('%s report%s', report_count, case when report_count = 1 then '' else 's' end);
  end if;

  if request_count > 0 then
    lines := lines || format('%s new contact message%s',
                             request_count, case when request_count = 1 then '' else 's' end);
    lines := lines || ''::text;
    for item in select * from jsonb_array_elements(request_rows) loop
      lines := lines || format('• [%s] %s', item->>'category', item->>'subject');
      lines := lines || format('  From: %s', item->>'email');
      if item->>'memorial_link' is not null then
        lines := lines || format('  Garden: %s', item->>'memorial_link');
      end if;
      lines := lines || ''::text;
      lines := lines || array(
        select '  ' || line from regexp_split_to_table(item->>'message', E'\n') as line
      );
      lines := lines || ''::text;
    end loop;
    parts := parts || format('%s message%s', request_count, case when request_count = 1 then '' else 's' end);
  end if;

  email_subject := 'Emberly Grove: ' || array_to_string(parts, ' and ');

  send_request_id := net.http_post(
    url := 'https://api.resend.com/emails',
    body := jsonb_build_object(
      'from', 'Emberly Grove <onboarding@resend.dev>',
      'to', jsonb_build_array(recipient),
      'subject', email_subject,
      'text', array_to_string(lines, E'\n')
    ),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || api_key,
      'Content-Type', 'application/json'
    ),
    timeout_milliseconds := 10000
  );

  update public.reports set alerted_at = now()
  where id in (select (value->>'id')::uuid from jsonb_array_elements(report_rows));
  update public.support_requests set alerted_at = now()
  where id in (select (value->>'id')::uuid from jsonb_array_elements(request_rows));
  if storage_alert then
    update public.app_settings set value = level_now, updated_at = now()
    where key = 'storage_alerted_level';
  end if;

  insert into private.alert_sends
    (request_id, subject, report_ids, support_ids, storage_level, previous_storage_level)
  values (
    send_request_id, email_subject,
    array(select (value->>'id')::uuid from jsonb_array_elements(report_rows)),
    array(select (value->>'id')::uuid from jsonb_array_elements(request_rows)),
    case when storage_alert then level_now end,
    case when storage_alert then alerted end
  );

  return email_subject;
end;
$function$

;

CREATE OR REPLACE FUNCTION private.display_name_problem(name text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when name is null or char_length(name) = 0 then 'empty'
    when char_length(name) > 40 then 'too_long'
    when name <> btrim(name) or name ~ '\s\s' then 'spacing'
    when name <> normalize(name, nfc) then 'normalization'
    when name ~ '[\u0001-\u001F\u007F-\u009F!"#$%&()*+/:;<=>?@\[\\\]^_`{|}~\u00A0-\u00BF\u00D7\u00F7\u061C\u180E\u2000-\u2018\u201A-\u2BFF\u3000-\u303F\uE000-\uF8FF\uFE00-\uFE0F\uFE30-\uFE4F\uFEFF\uFFF0-\uFFFF\U0001F000-\U0001FAFF\U000E0000-\U000E007F]' then 'characters'
    when name !~ '[^0-9 .,''’-]' then 'no_letter'
    when name ~* '\m(admin|administrator|moderator|mod|staff|support|official)\M'
      or name ~* '(memorial\s*garden|emberly\s*groves?)' then 'reserved'
    when name ~* '(^|[ .])www\.' or name ~* '\.(com|net|org|info|io|co|app|xyz|biz|me|ru)( |$)' then 'link'
    else null
  end;
$function$

;
