create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'contractor'
    check (role in ('contractor', 'admin')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_members (
  site_id uuid not null references public.sites (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member'
    check (role in ('site_supervisor', 'member')),
  created_at timestamptz not null default now(),
  primary key (site_id, user_id)
);

create index organization_members_user_id_idx
  on public.organization_members (user_id);
create index sites_organization_id_idx
  on public.sites (organization_id);
create index site_members_user_id_idx
  on public.site_members (user_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

create trigger sites_set_updated_at
before update on public.sites
for each row execute function public.set_updated_at();

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

insert into public.profiles (id, full_name)
select
  id,
  nullif(btrim(raw_user_meta_data ->> 'full_name'), '')
from auth.users
on conflict (id) do nothing;

create function public.add_organization_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.organization_members (organization_id, user_id, role)
  values (new.id, new.created_by, 'contractor');
  return new;
end;
$$;

create trigger organization_add_creator
after insert on public.organizations
for each row execute function public.add_organization_creator();

create function public.can_manage_organization(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members as organization_member
    where organization_member.organization_id = target_organization_id
      and organization_member.user_id = (select auth.uid())
      and organization_member.role in ('contractor', 'admin')
  );
$$;

create function public.can_access_site(target_site_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.site_members as site_member
      where site_member.site_id = target_site_id
        and site_member.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.sites as site
      join public.organization_members as organization_member
        on organization_member.organization_id = site.organization_id
      where site.id = target_site_id
        and organization_member.user_id = (select auth.uid())
        and organization_member.role in ('contractor', 'admin')
    );
$$;

create function public.can_manage_site(target_site_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.site_members as site_member
      where site_member.site_id = target_site_id
        and site_member.user_id = (select auth.uid())
        and site_member.role = 'site_supervisor'
    )
    or exists (
      select 1
      from public.sites as site
      join public.organization_members as organization_member
        on organization_member.organization_id = site.organization_id
      where site.id = target_site_id
        and organization_member.user_id = (select auth.uid())
        and organization_member.role in ('contractor', 'admin')
    );
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.add_organization_creator() from public, anon, authenticated;
revoke all on function public.can_manage_organization(uuid) from public, anon;
revoke all on function public.can_access_site(uuid) from public, anon;
revoke all on function public.can_manage_site(uuid) from public, anon;
grant execute on function public.can_manage_organization(uuid) to authenticated;
grant execute on function public.can_access_site(uuid) to authenticated;
grant execute on function public.can_manage_site(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.sites enable row level security;
alter table public.site_members enable row level security;

create policy "Users can view their own profile"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Organization members can view their organizations"
on public.organizations for select to authenticated
using (public.can_manage_organization(id));

create policy "Users can create organizations"
on public.organizations for insert to authenticated
with check (created_by = (select auth.uid()));

create policy "Organization managers can update organizations"
on public.organizations for update to authenticated
using (public.can_manage_organization(id))
with check (public.can_manage_organization(id));

create policy "Users can view their organization membership"
on public.organization_members for select to authenticated
using (
  user_id = (select auth.uid())
  or public.can_manage_organization(organization_id)
);

create policy "Organization managers can add members"
on public.organization_members for insert to authenticated
with check (public.can_manage_organization(organization_id));

create policy "Organization managers can update members"
on public.organization_members for update to authenticated
using (public.can_manage_organization(organization_id))
with check (public.can_manage_organization(organization_id));

create policy "Organization managers can remove members"
on public.organization_members for delete to authenticated
using (public.can_manage_organization(organization_id));

create policy "Site members and organization managers can view sites"
on public.sites for select to authenticated
using (public.can_access_site(id));

create policy "Organization managers can create sites"
on public.sites for insert to authenticated
with check (
  public.can_manage_organization(organization_id)
  and created_by = (select auth.uid())
);

create policy "Organization managers can update sites"
on public.sites for update to authenticated
using (public.can_manage_organization(organization_id))
with check (public.can_manage_organization(organization_id));

create policy "Site members can view site memberships"
on public.site_members for select to authenticated
using (public.can_access_site(site_id));

create policy "Site managers can add site members"
on public.site_members for insert to authenticated
with check (public.can_manage_site(site_id));

create policy "Site managers can update site members"
on public.site_members for update to authenticated
using (public.can_manage_site(site_id))
with check (public.can_manage_site(site_id));

create policy "Site managers can remove site members"
on public.site_members for delete to authenticated
using (public.can_manage_site(site_id));

revoke all
on public.profiles,
   public.organizations,
   public.organization_members,
   public.sites,
   public.site_members
from anon, authenticated;

grant usage on schema public to authenticated, service_role;

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

grant select on public.organizations to authenticated;
grant insert (name, created_by) on public.organizations to authenticated;
grant update (name) on public.organizations to authenticated;

grant select, delete on public.organization_members to authenticated;
grant insert (organization_id, user_id, role)
on public.organization_members to authenticated;
grant update (role) on public.organization_members to authenticated;

grant select on public.sites to authenticated;
grant insert (organization_id, name, created_by) on public.sites to authenticated;
grant update (name) on public.sites to authenticated;

grant select, delete on public.site_members to authenticated;
grant insert (site_id, user_id, role) on public.site_members to authenticated;
grant update (role) on public.site_members to authenticated;

grant all
on public.profiles,
   public.organizations,
   public.organization_members,
   public.sites,
   public.site_members
to service_role;
