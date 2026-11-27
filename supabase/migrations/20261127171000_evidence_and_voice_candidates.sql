insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'site-evidence',
  'site-evidence',
  false,
  12582912,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'audio/webm',
    'audio/ogg',
    'audio/wav',
    'audio/mpeg',
    'audio/mp4',
    'audio/aac'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  site_event_id uuid references public.site_events (id) on delete set null,
  uploaded_by uuid not null references auth.users (id) on delete restrict,
  bucket_id text not null default 'site-evidence'
    check (bucket_id = 'site-evidence'),
  storage_path text not null unique,
  file_name text not null check (char_length(btrim(file_name)) between 1 and 255),
  mime_type text not null check (mime_type in (
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'audio/webm',
    'audio/ogg',
    'audio/wav',
    'audio/mpeg',
    'audio/mp4',
    'audio/aac'
  )),
  size_bytes bigint not null check (size_bytes between 1 and 12582912),
  created_at timestamptz not null default now(),
  check (storage_path like site_id::text || '/%')
);

alter table public.site_events
  add column event_type text not null default 'manual_update',
  add column structured_fields jsonb not null default '{}'::jsonb
    check (jsonb_typeof(structured_fields) = 'object'),
  add column source text not null default 'manual'
    check (source in ('manual', 'voice')),
  add column transcript text,
  add constraint site_events_event_type_check
    check (event_type in (
      'manual_update',
      'material_delivery',
      'attendance',
      'work_progress',
      'site_observation',
      'other'
    ));

alter table public.site_events
  alter column occurred_on drop not null,
  alter column occurred_on drop default;

create table public.voice_candidates (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  evidence_id uuid not null unique references public.evidence (id) on delete restrict,
  created_by uuid not null references auth.users (id) on delete restrict,
  language text check (language is null or char_length(language) <= 35),
  transcript text not null check (char_length(btrim(transcript)) between 1 and 20000),
  event_type text not null check (event_type in (
    'material_delivery',
    'attendance',
    'work_progress',
    'site_observation',
    'other'
  )),
  occurred_on date,
  extracted_fields jsonb not null default '{}'::jsonb
    check (jsonb_typeof(extracted_fields) = 'object'),
  uncertainties text[] not null default '{}',
  review_status text not null default 'pending_review'
    check (review_status in ('pending_review', 'reported', 'confirmed', 'disputed')),
  reviewed_by uuid references auth.users (id) on delete restrict,
  reviewed_at timestamptz,
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  reviewed_transcript text
    check (reviewed_transcript is null or char_length(reviewed_transcript) <= 20000),
  reviewed_fields jsonb
    check (reviewed_fields is null or jsonb_typeof(reviewed_fields) = 'object'),
  reviewed_title text
    check (reviewed_title is null or char_length(btrim(reviewed_title)) between 1 and 160),
  reviewed_details text
    check (reviewed_details is null or char_length(btrim(reviewed_details)) between 1 and 5000),
  site_event_id uuid references public.site_events (id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    (review_status = 'pending_review' and reviewed_by is null and reviewed_at is null)
    or (review_status <> 'pending_review' and reviewed_by is not null and reviewed_at is not null)
  )
);

alter table public.evidence enable row level security;
alter table public.voice_candidates enable row level security;

create index evidence_site_created_idx
  on public.evidence (site_id, created_at desc);
create index evidence_event_idx
  on public.evidence (site_event_id);
create index voice_candidates_site_status_idx
  on public.voice_candidates (site_id, review_status, created_at desc);

create policy "Site members can view evidence metadata"
on public.evidence for select to authenticated
using (public.can_access_site(site_id));

create policy "Site members can add evidence metadata"
on public.evidence for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and public.can_access_site(site_id)
  and (
    site_event_id is null
    or exists (
      select 1
      from public.site_events as site_event
      where site_event.id = site_event_id
        and site_event.site_id = evidence.site_id
    )
  )
);

create policy "Site members can view voice candidates"
on public.voice_candidates for select to authenticated
using (public.can_access_site(site_id));

create policy "Site members can create voice candidates"
on public.voice_candidates for insert to authenticated
with check (
  created_by = (select auth.uid())
  and review_status = 'pending_review'
  and reviewed_by is null
  and reviewed_at is null
  and site_event_id is null
  and public.can_access_site(site_id)
  and exists (
    select 1
    from public.evidence as source_evidence
    where source_evidence.id = evidence_id
      and source_evidence.site_id = voice_candidates.site_id
      and source_evidence.uploaded_by = (select auth.uid())
      and source_evidence.mime_type like 'audio/%'
  )
);

create policy "Site members can read private site evidence"
on storage.objects for select to authenticated
using (
  bucket_id = 'site-evidence'
  and coalesce((storage.foldername(name))[1], '')
    ~ '^[0-9a-fA-F-]{36}$'
  and public.can_access_site(((storage.foldername(name))[1])::uuid)
);

create policy "Site members can upload private site evidence"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'site-evidence'
  and coalesce((storage.foldername(name))[1], '')
    ~ '^[0-9a-fA-F-]{36}$'
  and coalesce((storage.foldername(name))[2], '')
    = (select auth.uid())::text
  and public.can_access_site(((storage.foldername(name))[1])::uuid)
);

create function public.review_voice_candidate(
  target_candidate_id uuid,
  review_decision text,
  reviewed_transcript_value text,
  reviewed_fields_value jsonb,
  reviewed_title_value text,
  reviewed_details_value text,
  review_note_value text default null,
  reviewed_occurred_on date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  candidate public.voice_candidates;
  resulting_status text;
  created_event_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if review_decision not in ('save_reported', 'confirm', 'dispute') then
    raise exception 'Invalid review decision' using errcode = '22023';
  end if;

  if review_decision = 'dispute'
     and char_length(btrim(coalesce(review_note_value, ''))) = 0 then
    raise exception 'A reason is required when disputing a candidate'
      using errcode = '22023';
  end if;

  if char_length(coalesce(review_note_value, '')) > 1000
     or char_length(btrim(coalesce(reviewed_transcript_value, ''))) not between 1 and 20000
     or char_length(btrim(coalesce(reviewed_title_value, ''))) not between 1 and 160
     or char_length(btrim(coalesce(reviewed_details_value, ''))) not between 1 and 5000
     or jsonb_typeof(reviewed_fields_value) is distinct from 'object'
     or (select count(*) from jsonb_object_keys(reviewed_fields_value)) <> 6
     or not (reviewed_fields_value ?& array[
       'material',
       'quantity',
       'unit',
       'worker_count',
       'progress',
       'location'
     ])
     or jsonb_typeof(reviewed_fields_value -> 'material') not in ('string', 'null')
     or jsonb_typeof(reviewed_fields_value -> 'quantity') not in ('number', 'null')
     or jsonb_typeof(reviewed_fields_value -> 'unit') not in ('string', 'null')
     or jsonb_typeof(reviewed_fields_value -> 'worker_count') not in ('number', 'null')
     or jsonb_typeof(reviewed_fields_value -> 'progress') not in ('string', 'null')
     or jsonb_typeof(reviewed_fields_value -> 'location') not in ('string', 'null')
     or (reviewed_fields_value ->> 'quantity')::numeric < 0
     or (reviewed_fields_value ->> 'worker_count')::numeric < 0
     or (reviewed_fields_value ->> 'worker_count')::numeric
       <> trunc((reviewed_fields_value ->> 'worker_count')::numeric)
     or char_length(coalesce(reviewed_fields_value ->> 'material', '')) > 160
     or char_length(coalesce(reviewed_fields_value ->> 'unit', '')) > 80
     or char_length(coalesce(reviewed_fields_value ->> 'progress', '')) > 1000
     or char_length(coalesce(reviewed_fields_value ->> 'location', '')) > 200 then
    raise exception 'Reviewed values are invalid' using errcode = '22023';
  end if;

  select *
  into candidate
  from public.voice_candidates
  where id = target_candidate_id
  for update;

  if not found or not public.can_access_site(candidate.site_id) then
    raise exception 'Candidate not found or access denied' using errcode = '42501';
  end if;

  if candidate.review_status <> 'pending_review' then
    raise exception 'Candidate has already been reviewed' using errcode = '22023';
  end if;

  resulting_status := case review_decision
    when 'confirm' then 'confirmed'
    when 'dispute' then 'disputed'
    else 'reported'
  end;

  insert into public.site_events (
    site_id,
    created_by,
    title,
    details,
    occurred_on,
    status,
    event_type,
    structured_fields,
    source,
    transcript
  )
  values (
    candidate.site_id,
    current_user_id,
    btrim(reviewed_title_value),
    btrim(reviewed_details_value),
    coalesce(reviewed_occurred_on, candidate.occurred_on),
    resulting_status,
    candidate.event_type,
    reviewed_fields_value,
    'voice',
    btrim(reviewed_transcript_value)
  )
  returning id into created_event_id;

  update public.voice_candidates
  set
    review_status = resulting_status,
    reviewed_by = current_user_id,
    reviewed_at = now(),
    review_note = nullif(btrim(review_note_value), ''),
    reviewed_transcript = btrim(reviewed_transcript_value),
    reviewed_fields = reviewed_fields_value,
    reviewed_title = btrim(reviewed_title_value),
    reviewed_details = btrim(reviewed_details_value),
    site_event_id = created_event_id
  where id = target_candidate_id;

  update public.evidence
  set site_event_id = created_event_id
  where id = candidate.evidence_id;

  return created_event_id;
end;
$$;

create function public.create_voice_candidate(
  target_site_id uuid,
  target_storage_path text,
  target_file_name text,
  target_mime_type text,
  target_size_bytes bigint,
  detected_language text,
  original_transcript text,
  detected_event_type text,
  detected_occurred_on date,
  detected_fields jsonb,
  detected_uncertainties text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  new_evidence_id uuid;
  new_candidate_id uuid;
begin
  if current_user_id is null
     or not public.can_access_site(target_site_id) then
    raise exception 'Site not found or access denied' using errcode = '42501';
  end if;

  if target_mime_type not in (
    'audio/webm',
    'audio/ogg',
    'audio/wav',
    'audio/mpeg',
    'audio/mp4',
    'audio/aac'
  )
     or target_size_bytes not between 1 and 12582912
     or target_storage_path not like target_site_id::text || '/' || current_user_id::text || '/%'
     or not exists (
       select 1
       from storage.objects
       where bucket_id = 'site-evidence'
         and name = target_storage_path
     )
     or char_length(btrim(coalesce(target_file_name, ''))) not between 1 and 255
     or char_length(btrim(coalesce(original_transcript, ''))) not between 1 and 20000
     or char_length(coalesce(detected_language, '')) > 35
     or detected_event_type not in (
       'material_delivery',
       'attendance',
       'work_progress',
       'site_observation',
       'other'
     )
     or jsonb_typeof(detected_fields) is distinct from 'object'
     or (select count(*) from jsonb_object_keys(detected_fields)) <> 6
     or not (detected_fields ?& array[
       'material',
       'quantity',
       'unit',
       'worker_count',
       'progress',
       'location'
     ])
     or jsonb_typeof(detected_fields -> 'material') not in ('string', 'null')
     or jsonb_typeof(detected_fields -> 'quantity') not in ('number', 'null')
     or jsonb_typeof(detected_fields -> 'unit') not in ('string', 'null')
     or jsonb_typeof(detected_fields -> 'worker_count') not in ('number', 'null')
     or jsonb_typeof(detected_fields -> 'progress') not in ('string', 'null')
     or jsonb_typeof(detected_fields -> 'location') not in ('string', 'null')
     or (detected_fields ->> 'quantity')::numeric < 0
     or (detected_fields ->> 'worker_count')::numeric < 0
     or (detected_fields ->> 'worker_count')::numeric
       <> trunc((detected_fields ->> 'worker_count')::numeric)
     or char_length(coalesce(detected_fields ->> 'material', '')) > 160
     or char_length(coalesce(detected_fields ->> 'unit', '')) > 80
     or char_length(coalesce(detected_fields ->> 'progress', '')) > 1000
     or char_length(coalesce(detected_fields ->> 'location', '')) > 200
     or cardinality(coalesce(detected_uncertainties, '{}')) > 20
     or exists (
       select 1
       from unnest(coalesce(detected_uncertainties, '{}')) as item(value)
       where char_length(btrim(item.value)) not between 1 and 300
     ) then
    raise exception 'Voice candidate values are invalid' using errcode = '22023';
  end if;

  insert into public.evidence (
    site_id,
    uploaded_by,
    bucket_id,
    storage_path,
    file_name,
    mime_type,
    size_bytes
  )
  values (
    target_site_id,
    current_user_id,
    'site-evidence',
    target_storage_path,
    target_file_name,
    target_mime_type,
    target_size_bytes
  )
  returning id into new_evidence_id;

  insert into public.voice_candidates (
    site_id,
    evidence_id,
    created_by,
    language,
    transcript,
    event_type,
    occurred_on,
    extracted_fields,
    uncertainties
  )
  values (
    target_site_id,
    new_evidence_id,
    current_user_id,
    nullif(detected_language, ''),
    original_transcript,
    detected_event_type,
    detected_occurred_on,
    detected_fields,
    coalesce(detected_uncertainties, '{}')
  )
  returning id into new_candidate_id;

  return new_candidate_id;
end;
$$;

revoke all on function public.review_voice_candidate(
  uuid, text, text, jsonb, text, text, text, date
) from public, anon;
revoke all on function public.create_voice_candidate(
  uuid, text, text, text, bigint, text, text, text, date, jsonb, text[]
) from public, anon;
grant execute on function public.review_voice_candidate(
  uuid, text, text, jsonb, text, text, text, date
) to authenticated;
grant execute on function public.create_voice_candidate(
  uuid, text, text, text, bigint, text, text, text, date, jsonb, text[]
) to authenticated;

revoke all on public.evidence, public.voice_candidates from anon, authenticated;

grant select on public.evidence to authenticated;
grant insert (site_id, site_event_id, uploaded_by, bucket_id, storage_path, file_name, mime_type, size_bytes)
  on public.evidence to authenticated;
grant select on public.voice_candidates to authenticated;
grant insert (site_id, evidence_id, created_by, language, transcript, event_type, occurred_on, extracted_fields, uncertainties)
  on public.voice_candidates to authenticated;

grant all on public.evidence, public.voice_candidates to service_role;
