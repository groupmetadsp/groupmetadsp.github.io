begin;

create table if not exists public.platform_tool_events (
  event_id uuid primary key,
  tool_id text not null check (tool_id ~ '^[a-z0-9-]{1,80}$'),
  browser_id uuid not null,
  kind text not null check (kind in ('visit', 'result')),
  happened_at timestamptz not null default now()
);
create index if not exists platform_tool_events_date_idx
  on public.platform_tool_events (happened_at);
alter table public.platform_tool_events enable row level security;
revoke all on public.platform_tool_events from public, anon, authenticated;

create table if not exists public.platform_tool_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.platform_tool_admins enable row level security;
revoke all on public.platform_tool_admins from public, anon, authenticated;

create table if not exists public.platform_tool_tracking (
  tool_id text primary key,
  visits_since timestamptz not null default now(),
  results_since timestamptz
);
alter table public.platform_tool_tracking enable row level security;
revoke all on public.platform_tool_tracking from public, anon, authenticated;

create or replace function public.platform_tool_event(
  event_id uuid, tool_id text, browser_id uuid, kind text
) returns void language sql security definer set search_path = '' as $$
  insert into public.platform_tool_events (event_id, tool_id, browser_id, kind)
  select $1, $2, $3, $4 from public.platform_tool_tracking t
  where t.tool_id = $2 and t.visits_since <= now() and ($4 = 'visit' or ($4 = 'result' and t.results_since <= now()))
  on conflict on constraint platform_tool_events_pkey do nothing;
$$;
revoke all on function public.platform_tool_event(uuid,text,uuid,text) from public, anon, authenticated;
grant execute on function public.platform_tool_event(uuid,text,uuid,text) to anon, authenticated;

create or replace function public.platform_tool_report()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Novosibirsk')::date;
  report jsonb;
begin
  if not exists (select 1 from public.platform_tool_admins where user_id = auth.uid()) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;
  with events as (
    select e.*, (e.happened_at at time zone 'Asia/Novosibirsk')::date as day
    from public.platform_tool_events e
  ), periods as (
    select * from (values ('today', today), ('month', today - 29), ('all', '-infinity'::date)) p(period, start_day)
  ), per_tool as (
    select t.tool_id, t.visits_since, t.results_since, (
      select jsonb_object_agg(p.period, (
        select jsonb_build_object(
          'visits', count(*) filter (where e.kind = 'visit'),
          'results', count(*) filter (where e.kind = 'result'),
          'visitors', count(distinct browser_id) filter (where e.kind = 'visit'),
          'actors', count(distinct browser_id) filter (where e.kind = 'result'),
          'converted', count(distinct browser_id) filter (where e.kind = 'visit' and browser_id in (
            select r.browser_id from events r where r.tool_id = t.tool_id and r.kind = 'result' and r.day between p.start_day and today
          ))
        ) from events e where e.tool_id = t.tool_id and e.day between p.start_day and today
      )) from periods p
    ) as periods, (
      select coalesce(jsonb_object_agg(d.day, jsonb_build_object('visits', d.visits, 'results', d.results)), '{}'::jsonb)
      from (
        select e.day, count(*) filter (where kind = 'visit') as visits, count(*) filter (where kind = 'result') as results
        from events e where e.tool_id = t.tool_id and e.day between today - 30 and today
        group by e.day
      ) d
    ) as daily
    from public.platform_tool_tracking t
  )
  select jsonb_build_object('today', today, 'tools', coalesce(jsonb_agg(to_jsonb(per_tool)), '[]'::jsonb))
  into report from per_tool;
  return report;
end;
$$;
revoke all on function public.platform_tool_report() from public, anon, authenticated;
grant execute on function public.platform_tool_report() to authenticated;

insert into public.platform_tool_tracking (tool_id, results_since)
select tool_id, now()
from unnest(array[
  'apartment-catalog', 'parking-comparison', 'floor-configurator', 'meta-massing',
  'above-ground-parking', 'building-height', 'surface-parking-configurator',
  'massing-platforms', 'masonry-sp15', 'lintels', 'temperature-joints',
  'rebar-cutting', 'mat-mwkgx76m-m08whg'
]) tool_id
on conflict (tool_id) do nothing;

commit;
