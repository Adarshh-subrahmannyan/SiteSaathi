begin;

select plan(10);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data
)
values
  (
    '44444444-4444-4444-8444-444444444444',
    'authenticated',
    'authenticated',
    'site-event-contractor@example.test',
    '',
    now(),
    now(),
    now(),
    '{"full_name":"Site Event Contractor"}'
  ),
  (
    '55555555-5555-4555-8555-555555555555',
    'authenticated',
    'authenticated',
    'site-event-supervisor@example.test',
    '',
    now(),
    now(),
    now(),
    '{"full_name":"Site Event Supervisor"}'
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    'authenticated',
    'authenticated',
    'site-event-contractor-b@example.test',
    '',
    now(),
    now(),
    now(),
    '{"full_name":"Site Event Contractor B"}'
  );

insert into public.organizations (id, name, created_by)
values
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'Site Event Organization A',
    '44444444-4444-4444-8444-444444444444'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'Site Event Organization B',
    '66666666-6666-4666-8666-666666666666'
  );

insert into public.sites (id, organization_id, name, created_by)
values
  (
    'cccccccc-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'Event Test Site A',
    '44444444-4444-4444-8444-444444444444'
  ),
  (
    'dddddddd-0000-4000-8000-000000000002',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'Event Test Site B',
    '44444444-4444-4444-8444-444444444444'
  );

insert into public.site_members (site_id, user_id, role)
values (
  'cccccccc-0000-4000-8000-000000000001',
  '55555555-5555-4555-8555-555555555555',
  'site_supervisor'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '44444444-4444-4444-8444-444444444444',
  true
);

insert into public.site_events (
  id,
  site_id,
  created_by,
  title,
  details,
  occurred_on
)
values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'cccccccc-0000-4000-8000-000000000001',
  '44444444-4444-4444-8444-444444444444',
  'Foundation material arrived',
  'Reported delivery of cement bags; count not independently verified.',
  current_date
);

select is(
  (select status from public.site_events
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  'reported',
  'manual site updates start as reported'
);
select is(
  (select count(*) from public.event_status_history
    where event_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  1::bigint,
  'initial status is recorded in the status history'
);

select set_config(
  'request.jwt.claim.sub',
  '55555555-5555-4555-8555-555555555555',
  true
);
select is(
  (select count(*) from public.site_events
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  1::bigint,
  'assigned supervisor can read site updates'
);

select throws_ok(
  $$
    insert into public.site_events (
      site_id,
      created_by,
      title,
      details,
      occurred_on
    )
    values (
      'dddddddd-0000-4000-8000-000000000002',
      '55555555-5555-4555-8555-555555555555',
      'Unauthorized update',
      'This should be rejected.',
      current_date
    )
  $$,
  '42501',
  null,
  'supervisor cannot add updates to an unassigned site'
);
select throws_ok(
  $$
    update public.site_events
    set status = 'confirmed'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
  $$,
  '42501',
  null,
  'status cannot be changed by direct table update'
);
select throws_ok(
  $$
    select public.change_site_event_status(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'disputed',
      null
    )
  $$,
  '22023',
  null,
  'disputing an update requires a reason'
);

select public.change_site_event_status(
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'confirmed',
  'Reviewed against the supervisor daily log.'
);
select is(
  (select status from public.site_events
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  'confirmed',
  'assigned supervisor can confirm a reported update'
);
select is(
  (select count(*) from public.event_status_history
    where event_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
      and from_status = 'reported'
      and to_status = 'confirmed'
      and changed_by = '55555555-5555-4555-8555-555555555555'),
  1::bigint,
  'status history records who changed the update and the transition'
);

select set_config(
  'request.jwt.claim.sub',
  '44444444-4444-4444-8444-444444444444',
  true
);
select is(
  (select count(*) from public.site_events
    where site_id = 'dddddddd-0000-4000-8000-000000000002'),
  0::bigint,
  'organization member cannot read another organization’s site updates'
);
select is(
  (select count(*) from public.event_status_history
    where event_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  2::bigint,
  'authorized site member can read the complete status history'
);

reset role;
select * from finish();
rollback;
