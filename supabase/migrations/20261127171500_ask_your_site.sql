-- Phase 5: Ask Your Site search index and site-scoped record retrieval RPC

create index if not exists site_events_fts_idx
  on public.site_events
  using gin (
    to_tsvector('simple', title || ' ' || details || ' ' || coalesce(transcript, '') || ' ' || event_type)
  );

create or replace function public.search_site_records(
  target_site_id uuid,
  search_query text,
  result_limit integer default 20
)
returns table (
  id uuid,
  site_id uuid,
  title text,
  details text,
  occurred_on date,
  status text,
  event_type text,
  source text,
  transcript text,
  structured_fields jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.can_access_site(target_site_id) then
    raise exception 'Site access denied' using errcode = '42501';
  end if;

  return query
  select
    se.id,
    se.site_id,
    se.title,
    se.details,
    se.occurred_on,
    se.status,
    se.event_type,
    se.source,
    se.transcript,
    se.structured_fields,
    se.created_at
  from public.site_events as se
  where se.site_id = target_site_id
    and (
      search_query is null
      or btrim(search_query) = ''
      or to_tsvector('simple', se.title || ' ' || se.details || ' ' || coalesce(se.transcript, '') || ' ' || se.event_type)
         @@ websearch_to_tsquery('simple', search_query)
      or se.title ilike '%' || btrim(search_query) || '%'
      or se.details ilike '%' || btrim(search_query) || '%'
    )
  order by se.occurred_on desc nulls last, se.created_at desc
  limit coalesce(result_limit, 20);
end;
$$;
