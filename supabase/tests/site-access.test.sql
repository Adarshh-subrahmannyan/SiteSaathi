begin;

select plan(7);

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
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'contractor@example.test',
    '',
    now(),
    now(),
    now(),
    '{"full_name":"Test Contractor"}'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'contractor-b@example.test',
    '',
    now(),
    now(),
    now(),
    '{"full_name":"Test Contractor B"}'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'authenticated',
    'authenticated',
    'supervisor@example.test',
    '',
    now(),
    now(),
    now(),
    '{"full_name":"Test Site Supervisor"}'
  );

insert into public.organizations (id, name, created_by)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Contractor A',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Contractor B',
    '22222222-2222-4222-8222-222222222222'
  );

insert into public.sites (id, organization_id, name, created_by)
values
  (
    'aaaaaaaa-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Site A',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    'bbbbbbbb-0000-4000-8000-000000000002',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Site B',
    '22222222-2222-4222-8222-222222222222'
  ),
  (
    'aaaaaaaa-0000-4000-8000-000000000003',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Site A2',
    '11111111-1111-4111-8111-111111111111'
  );

insert into public.site_members (site_id, user_id, role)
values (
  'aaaaaaaa-0000-4000-8000-000000000001',
  '33333333-3333-4333-8333-333333333333',
  'site_supervisor'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
select is(
  (select count(*) from public.sites where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  1::bigint,
  'contractor can read a site in their organization'
);

select set_config(
  'request.jwt.claim.sub',
  '22222222-2222-4222-8222-222222222222',
  true
);
select is(
  (select count(*) from public.sites where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  0::bigint,
  'a different contractor cannot read another organization site'
);
select is(
  (select count(*) from public.sites where id = 'bbbbbbbb-0000-4000-8000-000000000002'),
  1::bigint,
  'contractor can read their own organization site'
);
select throws_ok(
  $$
    insert into public.site_members (site_id, user_id, role)
    values (
      'aaaaaaaa-0000-4000-8000-000000000001',
      '22222222-2222-4222-8222-222222222222',
      'member'
    )
  $$,
  '42501',
  null,
  'a user cannot add themselves to another organization site'
);

select set_config(
  'request.jwt.claim.sub',
  '33333333-3333-4333-8333-333333333333',
  true
);
select is(
  (select count(*) from public.sites where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  1::bigint,
  'site supervisor can read their assigned site'
);
select is(
  (select count(*) from public.sites where id = 'aaaaaaaa-0000-4000-8000-000000000003'),
  0::bigint,
  'site supervisor cannot read an unassigned site in the same organization'
);
select throws_ok(
  $$
    insert into public.site_members (site_id, user_id, role)
    values (
      'aaaaaaaa-0000-4000-8000-000000000003',
      '33333333-3333-4333-8333-333333333333',
      'member'
    )
  $$,
  '42501',
  null,
  'site supervisor cannot add members to an unassigned site'
);

reset role;
select * from finish();
rollback;
