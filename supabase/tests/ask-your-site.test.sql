begin;

select plan(7);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_user_meta_data
)
values
  (
    '66666666-6666-4666-8666-666666666666', 'authenticated', 'authenticated',
    'search-owner@example.test', '', now(), now(), now(),
    '{"full_name":"Search Owner"}'
  ),
  (
    '99999999-9999-4999-8999-999999999999', 'authenticated', 'authenticated',
    'search-outsider@example.test', '', now(), now(), now(),
    '{"full_name":"Search Outsider"}'
  );

insert into public.organizations (id, name, created_by)
values (
  'ffffffff-0000-4000-8000-000000000001',
  'Search Test Org',
  '66666666-6666-4666-8666-666666666666'
);

insert into public.sites (id, organization_id, name, created_by)
values (
  'ffffffff-0000-4000-8000-000000000002',
  'ffffffff-0000-4000-8000-000000000001',
  'Search Test Site',
  '66666666-6666-4666-8666-666666666666'
);

insert into public.site_events (
  id, site_id, created_by, title, details, occurred_on, status, event_type
)
values
  (
    'ffffffff-0000-4000-8000-000000000010',
    'ffffffff-0000-4000-8000-000000000002',
    '66666666-6666-4666-8666-666666666666',
    '50 Bags Cement Delivered',
    'Delivered by ABC Traders to site store room. Unloaded and stacked.',
    '2026-11-20',
    'confirmed',
    'material_delivery'
  ),
  (
    'ffffffff-0000-4000-8000-000000000011',
    'ffffffff-0000-4000-8000-000000000002',
    '66666666-6666-4666-8666-666666666666',
    'First Floor Slab Concrete Poured',
    'RMC transit mixer delivered 12 cubic meters. Compaction completed.',
    '2026-11-22',
    'documented',
    'work_progress'
  );

-- Test 1: Anonymous users cannot call search_site_records
select throws_ok(
  $$select * from public.search_site_records('ffffffff-0000-4000-8000-000000000002', 'cement')$$,
  '42501',
  'Authentication required',
  'Anonymous search raises an authentication error'
);

-- Test 2: Authenticated outsider cannot search site records
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '99999999-9999-4999-8999-999999999999',
  true
);

select throws_ok(
  $$select * from public.search_site_records('ffffffff-0000-4000-8000-000000000002', 'cement')$$,
  '42501',
  'Site access denied',
  'Outsider cannot search records from another site'
);

-- Test 3: Site member can search by keyword
select set_config(
  'request.jwt.claim.sub',
  '66666666-6666-4666-8666-666666666666',
  true
);

select results_eq(
  $$select title from public.search_site_records('ffffffff-0000-4000-8000-000000000002', 'cement')$$,
  $$values ('50 Bags Cement Delivered')$$,
  'Site owner finds cement delivery update'
);

-- Test 4: Search for slab progress
select results_eq(
  $$select title from public.search_site_records('ffffffff-0000-4000-8000-000000000002', 'slab')$$,
  $$values ('First Floor Slab Concrete Poured')$$,
  'Site owner finds slab concrete progress update'
);

-- Test 5: Search for non-existent term returns empty
select is_empty(
  $$select * from public.search_site_records('ffffffff-0000-4000-8000-000000000002', 'excavator')$$,
  'Search for unrecorded term returns empty set'
);

-- Test 6: Empty query returns all site events up to limit
select results_eq(
  $$select count(*)::integer from public.search_site_records('ffffffff-0000-4000-8000-000000000002', '')$$,
  $$values (2)$$,
  'Empty query returns all accessible site records'
);

-- Test 7: Verify status is correctly preserved
select results_eq(
  $$select status from public.search_site_records('ffffffff-0000-4000-8000-000000000002', 'cement')$$,
  $$values ('confirmed')$$,
  'Record status is accurately preserved in search results'
);

rollback;
