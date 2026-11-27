-- Synthetic Seed Data for SiteSaathi Evaluator and Local Testing
-- Evaluator Account: evaluator@sitesaathi.local / TestPassword123!

create extension if not exists pgcrypto;

-- 1. Evaluator auth user
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values (
  '11111111-1111-4111-8111-111111111111',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'evaluator@sitesaathi.local',
  crypt('TestPassword123!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Site Evaluator"}',
  now(),
  now()
)
on conflict (id) do nothing;

-- 2. Evaluator profile
insert into public.profiles (id, full_name, created_at, updated_at)
values (
  '11111111-1111-4111-8111-111111111111',
  'Site Evaluator',
  now(),
  now()
)
on conflict (id) do nothing;

-- 3. Synthetic Organization
insert into public.organizations (id, name, created_by, created_at, updated_at)
values (
  '22222222-2222-4222-8222-222222222222',
  'Apex Residential Builders',
  '11111111-1111-4111-8111-111111111111',
  now(),
  now()
)
on conflict (id) do nothing;

-- 4. Organization membership
insert into public.organization_members (organization_id, user_id, role, created_at)
values (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'contractor',
  now()
)
on conflict (organization_id, user_id) do nothing;

-- 5. Synthetic Site
insert into public.sites (id, organization_id, name, created_by, created_at, updated_at)
values (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  'Greenfield Heights Villa #12',
  '11111111-1111-4111-8111-111111111111',
  now(),
  now()
)
on conflict (id) do nothing;

-- 6. Site membership
insert into public.site_members (site_id, user_id, role, created_at)
values (
  '33333333-3333-4333-8333-333333333333',
  '11111111-1111-4111-8111-111111111111',
  'site_supervisor',
  now()
)
on conflict (site_id, user_id) do nothing;

-- 7. Synthetic Site Events
insert into public.site_events (
  id,
  site_id,
  created_by,
  title,
  details,
  occurred_on,
  status,
  event_type,
  structured_fields,
  source,
  transcript,
  created_at
)
values
  (
    '44444444-4444-4444-8444-444444444001',
    '33333333-3333-4333-8333-333333333333',
    '11111111-1111-4111-8111-111111111111',
    '50 Bags Ultratech Cement Delivered',
    '50 bags Grade 53 cement delivered by BuildMart Traders. Stacked on wooden pallets in site store room.',
    '2026-11-20',
    'confirmed',
    'material_delivery',
    '{"material": "cement", "quantity": 50, "unit": "bags", "location": "store room"}',
    'manual',
    null,
    now() - interval '7 days'
  ),
  (
    '44444444-4444-4444-8444-444444444002',
    '33333333-3333-4333-8333-333333333333',
    '11111111-1111-4111-8111-111111111111',
    'First Floor Slab Concrete Poured',
    'M25 grade ready-mix concrete poured for first floor roof slab (1400 sqft). Compaction and curing bunds completed.',
    '2026-11-22',
    'documented',
    'work_progress',
    '{"progress": "first floor slab cast", "location": "first floor", "worker_count": 8}',
    'manual',
    null,
    now() - interval '5 days'
  ),
  (
    '44444444-4444-4444-8444-444444444003',
    '33333333-3333-4333-8333-333333333333',
    '11111111-1111-4111-8111-111111111111',
    'Sand Delivery Quantity Discrepancy',
    'Reported 400 cubic feet river sand delivery from Apex Quarry. Disputed by supervisor due to missing weighbridge slip and wet sand volume.',
    '2026-11-24',
    'disputed',
    'material_delivery',
    '{"material": "river sand", "quantity": 400, "unit": "cu.ft"}',
    'manual',
    null,
    now() - interval '3 days'
  ),
  (
    '44444444-4444-4444-8444-444444444004',
    '33333333-3333-4333-8333-333333333333',
    '11111111-1111-4111-8111-111111111111',
    'Plumbing Rough-in & Wall Chasing',
    'Ground floor bathroom plumbing lines chased and CPVC pipes installed. Hydrostatic pressure test scheduled.',
    '2026-11-26',
    'reported',
    'work_progress',
    '{"progress": "plumbing rough-in installed", "location": "ground floor"}',
    'manual',
    null,
    now() - interval '1 day'
  ),
  (
    '44444444-4444-4444-8444-444444444005',
    '33333333-3333-4333-8333-333333333333',
    '11111111-1111-4111-8111-111111111111',
    'Daily Masonry and Steel Attendance',
    '12 masons and 4 steel fixers present on site for ground floor brickwork and lintel beam reinforcement.',
    '2026-11-26',
    'confirmed',
    'attendance',
    '{"worker_count": 16, "location": "ground floor"}',
    'manual',
    null,
    now() - interval '1 day'
  )
on conflict (id) do nothing;

-- 8. Status History for events
insert into public.event_status_history (
  id,
  event_id,
  from_status,
  to_status,
  changed_by,
  note,
  changed_at
)
values
  (
    gen_random_uuid(),
    '44444444-4444-4444-8444-444444444001',
    'reported',
    'confirmed',
    '11111111-1111-4111-8111-111111111111',
    'Physical bag count verified at store room.',
    now() - interval '7 days'
  ),
  (
    gen_random_uuid(),
    '44444444-4444-4444-8444-444444444003',
    'reported',
    'disputed',
    '11111111-1111-4111-8111-111111111111',
    'Delivery slip missing and truck volume appears less than 400 cu.ft.',
    now() - interval '3 days'
  )
on conflict (id) do nothing;

-- 9. Synthetic Evidence Records
insert into public.evidence (
  id,
  site_id,
  site_event_id,
  uploaded_by,
  bucket_id,
  storage_path,
  file_name,
  mime_type,
  size_bytes,
  created_at
)
values
  (
    '55555555-5555-4555-8555-555555555001',
    '33333333-3333-4333-8333-333333333333',
    '44444444-4444-4444-8444-444444444001',
    '11111111-1111-4111-8111-111111111111',
    'site-evidence',
    '33333333-3333-4333-8333-333333333333/11111111-1111-4111-8111-111111111111/cement_delivery_slip.pdf',
    'cement_delivery_slip.pdf',
    'application/pdf',
    142500,
    now() - interval '7 days'
  ),
  (
    '55555555-5555-4555-8555-555555555002',
    '33333333-3333-4333-8333-333333333333',
    '44444444-4444-4444-8444-444444444002',
    '11111111-1111-4111-8111-111111111111',
    'site-evidence',
    '33333333-3333-4333-8333-333333333333/11111111-1111-4111-8111-111111111111/first_floor_slab_inspection.jpg',
    'first_floor_slab_inspection.jpg',
    'image/jpeg',
    845000,
    now() - interval '5 days'
  )
on conflict (id) do nothing;

-- 10. Synthetic Voice Candidate in Review Queue
insert into public.evidence (
  id,
  site_id,
  uploaded_by,
  bucket_id,
  storage_path,
  file_name,
  mime_type,
  size_bytes,
  created_at
)
values (
  '55555555-5555-4555-8555-555555555003',
  '33333333-3333-4333-8333-333333333333',
  '11111111-1111-4111-8111-111111111111',
  'site-evidence',
  '33333333-3333-4333-8333-333333333333/11111111-1111-4111-8111-111111111111/voice_update_candidate.webm',
  'voice_update_candidate.webm',
  'audio/webm',
  128000,
  now() - interval '2 hours'
)
on conflict (id) do nothing;

insert into public.voice_candidates (
  id,
  site_id,
  evidence_id,
  created_by,
  language,
  transcript,
  event_type,
  occurred_on,
  extracted_fields,
  uncertainties,
  review_status,
  created_at
)
values (
  '66666666-6666-4666-8666-666666666001',
  '33333333-3333-4333-8333-333333333333',
  '55555555-5555-4555-8555-555555555003',
  '11111111-1111-4111-8111-111111111111',
  'ml',
  'ഇന്ന് സൈറ്റിൽ 10 ചാക്ക് സിമന്റും 2 ലോഡ് മണലും എത്തി. 12 തൊഴിലാളികൾ ഉണ്ടായിരുന്നു.',
  'material_delivery',
  current_date,
  '{"material": "cement", "quantity": 10, "unit": "bags", "worker_count": 12}',
  array['Delivery slip has not yet been physically verified.', 'Exact volume per sand load not specified.'],
  'pending_review',
  now() - interval '2 hours'
)
on conflict (id) do nothing;
