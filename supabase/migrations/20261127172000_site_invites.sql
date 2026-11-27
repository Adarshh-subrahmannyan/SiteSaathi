-- Phase 6 UI alignment: site invite codes for onboarding and site-scoped member name lookup

create table if not exists public.site_invites (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9-]{6,32}$'),
  role text not null default 'member'
    check (role in ('site_supervisor', 'member')),
  created_by uuid not null references auth.users (id) on delete restrict,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

create index if not exists site_invites_site_idx
  on public.site_invites (site_id, created_at desc);

alter table public.site_invites enable row level security;

create policy "Site managers can view site invites"
on public.site_invites for select to authenticated
using (public.can_manage_site(site_id));

create policy "Site managers can create site invites"
on public.site_invites for insert to authenticated
with check (
  created_by = (select auth.uid())
  and public.can_manage_site(site_id)
);

create policy "Site managers can delete site invites"
on public.site_invites for delete to authenticated
using (public.can_manage_site(site_id));

create or replace function public.accept_site_invite(invite_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  normalized_code text := upper(btrim(coalesce(invite_code, '')));
  invite_record public.site_invites;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if normalized_code = '' then
    raise exception 'Invite code is required' using errcode = '22023';
  end if;

  select *
  into invite_record
  from public.site_invites
  where code = normalized_code
    and expires_at > now();

  if not found then
    raise exception 'Invite code is invalid or has expired' using errcode = '22023';
  end if;

  insert into public.site_members (site_id, user_id, role)
  values (invite_record.site_id, current_user_id, invite_record.role)
  on conflict (site_id, user_id) do nothing;

  return invite_record.site_id;
end;
$$;

create or replace function public.get_site_member_profiles(target_site_id uuid)
returns table (
  user_id uuid,
  full_name text,
  role text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.can_access_site(target_site_id) then
    raise exception 'Site access denied' using errcode = '42501';
  end if;

  return query
  select
    p.id as user_id,
    p.full_name,
    coalesce(sm.role, om.role, 'member') as role
  from public.profiles as p
  left join public.site_members as sm
    on sm.user_id = p.id
   and sm.site_id = target_site_id
  left join public.sites as s
    on s.id = target_site_id
  left join public.organization_members as om
    on om.user_id = p.id
   and om.organization_id = s.organization_id
  where sm.user_id is not null
     or om.user_id is not null
     or exists (
       select 1
       from public.site_events as se
       where se.site_id = target_site_id
         and se.created_by = p.id
     );
end;
$$;

revoke all on function public.accept_site_invite(text) from public, anon;
revoke all on function public.get_site_member_profiles(uuid) from public, anon;
grant execute on function public.accept_site_invite(text) to authenticated;
grant execute on function public.get_site_member_profiles(uuid) to authenticated;

revoke all on public.site_invites from anon, authenticated;
grant select, delete on public.site_invites to authenticated;
grant insert (site_id, code, role, created_by, expires_at)
  on public.site_invites to authenticated;
grant all on public.site_invites to service_role;
