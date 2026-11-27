begin;

select plan(14);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_user_meta_data
)
values
  (
    '77777777-7777-4777-8777-777777777777', 'authenticated', 'authenticated',
    'voice-owner@example.test', '', now(), now(), now(),
    '{"full_name":"Voice Owner"}'
  ),
  (
    '88888888-8888-4888-8888-888888888888', 'authenticated', 'authenticated',
    'voice-outsider@example.test', '', now(), now(), now(),
    '{"full_name":"Voice Outsider"}'
  );

insert into public.organizations (id, name, created_by)
values (
  'eeeeeeee-0000-4000-8000-000000000001',
  'Voice Test Organization',
  '77777777-7777-4777-8777-777777777777'
);

insert into public.sites (id, organization_id, name, created_by)
values (
  'eeeeeeee-0000-4000-8000-000000000002',
  'eeeeeeee-0000-4000-8000-000000000001',
  'Voice Test Site',
  '77777777-7777-4777-8777-777777777777'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '77777777-7777-4777-8777-777777777777',
  true
);

insert into public.evidence (
  id, site_id, uploaded_by, bucket_id, storage_path, file_name, mime_type, size_bytes
)
values (
  'eeeeeeee-0000-4000-8000-000000000003',
  'eeeeeeee-0000-4000-8000-000000000002',
  '77777777-7777-4777-8777-777777777777',
  'site-evidence',
  'eeeeeeee-0000-4000-8000-000000000002/77777777-7777-4777-8777-777777777777/source.webm',
  'source.webm',
  'audio/webm',
  1024
);

insert into public.voice_candidates (
  id, site_id, evidence_id, created_by, language, transcript, event_type,
  occurred_on, extracted_fields, uncertainties
)
values (
  'eeeeeeee-0000-4000-8000-000000000004',
  'eeeeeeee-0000-4000-8000-000000000002',
  'eeeeeeee-0000-4000-8000-000000000003',
  '77777777-7777-4777-8777-777777777777',
  'ml',
  'ഇന്ന് സൈറ്റിൽ സിമന്റ് എത്തി.',
  'material_delivery',
  null,
  '{"material":"cement","quantity":null,"unit":"bags","worker_count":null,"progress":null,"location":null}',
  array['Delivery quantity was not stated.']
);

select is(
  (select count(*) from public.evidence
    where id = 'eeeeeeee-0000-4000-8000-000000000003'),
  1::bigint,
  'site member can read private evidence metadata'
);
select is(
  (select review_status from public.voice_candidates
    where id = 'eeeeeeee-0000-4000-8000-000000000004'),
  'pending_review',
  'voice extraction remains pending before a human review'
);
select is(
  (select occurred_on from public.voice_candidates
    where id = 'eeeeeeee-0000-4000-8000-000000000004'),
  null::date,
  'an unstated date remains null on the candidate'
);

select set_config(
  'request.jwt.claim.sub',
  '88888888-8888-4888-8888-888888888888',
  true
);
select is(
  (select count(*) from public.evidence
    where id = 'eeeeeeee-0000-4000-8000-000000000003'),
  0::bigint,
  'unrelated user cannot read private evidence metadata'
);
select is(
  (select count(*) from public.voice_candidates
    where id = 'eeeeeeee-0000-4000-8000-000000000004'),
  0::bigint,
  'unrelated user cannot read another site voice candidate'
);
select throws_ok(
  $$
    select public.review_voice_candidate(
      'eeeeeeee-0000-4000-8000-000000000004',
      'confirm',
      'Unapproved transcript',
      '{"material":null,"quantity":null,"unit":null,"worker_count":null,"progress":null,"location":null}',
      'Unauthorized',
      'Must fail',
      null,
      null
    )
  $$,
  '42501',
  null,
  'unrelated user cannot review a site voice candidate'
);

select set_config(
  'request.jwt.claim.sub',
  '77777777-7777-4777-8777-777777777777',
  true
);
select throws_ok(
  $$
    select public.review_voice_candidate(
      'eeeeeeee-0000-4000-8000-000000000004',
      'confirm',
      'Corrected transcript',
      '{"material":null,"quantity":null,"unit":null,"worker_count":null,"progress":null,"location":null,"extra":"not allowed"}',
      'Delivery',
      'Cement delivery',
      null,
      null
    )
  $$,
  '22023',
  'Reviewed values are invalid',
  'review RPC rejects fields outside the server-side contract'
);
select lives_ok(
  $$
    select public.review_voice_candidate(
      'eeeeeeee-0000-4000-8000-000000000004',
      'save_reported',
      'Corrected transcript',
      '{"material":"cement","quantity":null,"unit":"bags","worker_count":null,"progress":null,"location":null}',
      'Cement delivery',
      'The original recording reports a cement delivery.',
      'Confirmed date not stated.',
      null
    )
  $$,
  'site member can review a candidate as reported without inventing a date'
);
select is(
  (select review_status from public.voice_candidates
    where id = 'eeeeeeee-0000-4000-8000-000000000004'),
  'reported',
  'review decision is stored on the candidate'
);
select is(
  (select reviewed_by from public.voice_candidates
    where id = 'eeeeeeee-0000-4000-8000-000000000004'),
  '77777777-7777-4777-8777-777777777777'::uuid,
  'reviewer identity is recorded'
);
select is(
  (select transcript from public.voice_candidates
    where id = 'eeeeeeee-0000-4000-8000-000000000004'),
  'ഇന്ന് സൈറ്റിൽ സിമന്റ് എത്തി.',
  'original transcript is preserved after correction'
);
select is(
  (select occurred_on from public.site_events
    where id = (select site_event_id from public.voice_candidates
      where id = 'eeeeeeee-0000-4000-8000-000000000004')),
  null::date,
  'reviewed event retains a null date when the source did not state one'
);
select is(
  (select source from public.site_events
    where id = (select site_event_id from public.voice_candidates
      where id = 'eeeeeeee-0000-4000-8000-000000000004')),
  'voice',
  'confirmed site event retains its voice source'
);
select is(
  (select count(*) from public.event_status_history
    where event_id = (select site_event_id from public.voice_candidates
      where id = 'eeeeeeee-0000-4000-8000-000000000004')
      and to_status = 'reported'
      and changed_by = '77777777-7777-4777-8777-777777777777'),
  1::bigint,
  'human review is reflected in event status history'
);

reset role;
select * from finish();
rollback;
