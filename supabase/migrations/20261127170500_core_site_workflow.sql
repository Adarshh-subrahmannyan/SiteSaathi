create table public.site_events (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  details text not null check (char_length(btrim(details)) between 1 and 5000),
  occurred_on date not null default current_date,
  status text not null default 'reported'
    check (status in ('reported', 'documented', 'confirmed', 'disputed')),
  created_at timestamptz not null default now()
);

create table public.event_status_history (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.site_events (id) on delete cascade,
  from_status text
    check (from_status is null or from_status in ('reported', 'documented', 'confirmed', 'disputed')),
  to_status text not null
    check (to_status in ('reported', 'documented', 'confirmed', 'disputed')),
  changed_by uuid not null references auth.users (id) on delete restrict,
  note text check (note is null or char_length(note) <= 1000),
  changed_at timestamptz not null default now()
);

create index site_events_site_timeline_idx
  on public.site_events (site_id, occurred_on desc, created_at desc);
create index event_status_history_event_idx
  on public.event_status_history (event_id, changed_at desc);

alter table public.site_events enable row level security;
alter table public.event_status_history enable row level security;

create policy "Site members can view site events"
on public.site_events for select to authenticated
using (public.can_access_site(site_id));

create policy "Site members can report site events"
on public.site_events for insert to authenticated
with check (
  created_by = (select auth.uid())
  and status = 'reported'
  and public.can_access_site(site_id)
);

create policy "Site members can view event status history"
on public.event_status_history for select to authenticated
using (
  exists (
    select 1
    from public.site_events as site_event
    where site_event.id = event_id
      and public.can_access_site(site_event.site_id)
  )
);

create function public.create_site_with_organization(
  site_name text,
  target_organization_id uuid default null,
  new_organization_name text default null
)
returns public.sites
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  resolved_organization_id uuid := target_organization_id;
  created_site public.sites;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if char_length(btrim(coalesce(site_name, ''))) not between 1 and 120 then
    raise exception 'Site name must be between 1 and 120 characters'
      using errcode = '22023';
  end if;

  if resolved_organization_id is null then
    if char_length(btrim(coalesce(new_organization_name, ''))) not between 1 and 120 then
      raise exception 'Organization name must be between 1 and 120 characters'
        using errcode = '22023';
    end if;

    insert into public.organizations (name, created_by)
    values (btrim(new_organization_name), current_user_id)
    returning id into resolved_organization_id;
  elsif not public.can_manage_organization(resolved_organization_id) then
    raise exception 'Organization access denied' using errcode = '42501';
  end if;

  insert into public.sites (organization_id, name, created_by)
  values (resolved_organization_id, btrim(site_name), current_user_id)
  returning * into created_site;

  return created_site;
end;
$$;

create function public.record_initial_event_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.event_status_history (
    event_id,
    from_status,
    to_status,
    changed_by,
    note
  )
  values (
    new.id,
    null,
    new.status,
    new.created_by,
    'Manual update submitted'
  );
  return new;
end;
$$;

create trigger site_event_initial_status
after insert on public.site_events
for each row execute function public.record_initial_event_status();

create function public.change_site_event_status(
  target_event_id uuid,
  new_status text,
  change_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  current_event public.site_events;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if new_status not in ('reported', 'documented', 'confirmed', 'disputed') then
    raise exception 'Invalid event status' using errcode = '22023';
  end if;

  if char_length(coalesce(change_note, '')) > 1000 then
    raise exception 'Status note must be at most 1000 characters'
      using errcode = '22023';
  end if;

  if new_status = 'disputed' and char_length(btrim(coalesce(change_note, ''))) = 0 then
    raise exception 'A reason is required when disputing an update'
      using errcode = '22023';
  end if;

  select *
  into current_event
  from public.site_events
  where id = target_event_id
  for update;

  if not found or not public.can_manage_site(current_event.site_id) then
    raise exception 'Event not found or access denied' using errcode = '42501';
  end if;

  if current_event.status = new_status then
    raise exception 'The event already has this status' using errcode = '22023';
  end if;

  update public.site_events
  set status = new_status
  where id = target_event_id;

  insert into public.event_status_history (
    event_id,
    from_status,
    to_status,
    changed_by,
    note
  )
  values (
    target_event_id,
    current_event.status,
    new_status,
    current_user_id,
    nullif(btrim(change_note), '')
  );
end;
$$;

revoke all on function public.create_site_with_organization(text, uuid, text)
  from public, anon;
revoke all on function public.record_initial_event_status()
  from public, anon, authenticated;
revoke all on function public.change_site_event_status(uuid, text, text)
  from public, anon;

grant execute on function public.create_site_with_organization(text, uuid, text)
  to authenticated;
grant execute on function public.change_site_event_status(uuid, text, text)
  to authenticated;

revoke all on public.site_events, public.event_status_history
  from anon, authenticated;

grant select on public.site_events to authenticated;
grant insert (site_id, created_by, title, details, occurred_on)
  on public.site_events to authenticated;
grant select on public.event_status_history to authenticated;

grant all on public.site_events, public.event_status_history to service_role;
