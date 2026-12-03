begin;

create table if not exists public.platform_tool_reset_state (
  singleton boolean primary key default true check (singleton),
  reset_at timestamptz not null
);
alter table public.platform_tool_reset_state enable row level security;
revoke all on public.platform_tool_reset_state from public, anon, authenticated;

create or replace function public.platform_tool_reset()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.platform_tool_admins where user_id = auth.uid()) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;
  insert into public.platform_tool_reset_state (singleton, reset_at)
  values (true, clock_timestamp())
  on conflict (singleton) do update set reset_at = greatest(public.platform_tool_reset_state.reset_at, excluded.reset_at);
end;
$$;
revoke all on function public.platform_tool_reset() from public, anon, authenticated;
grant execute on function public.platform_tool_reset() to authenticated;

create or replace function public.platform_tool_report()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Novosibirsk')::date;
  report jsonb;
  cutoff timestamptz;
begin
  if not exists (select 1 from public.platform_tool_admins where user_id = auth.uid()) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;
  select reset_at into cutoff from public.platform_tool_reset_state where singleton;
  with events as (
    select e.*, (e.happened_at at time zone 'Asia/Novosibirsk')::date as day
    from public.platform_tool_events e
    where cutoff is null or e.happened_at >= cutoff
  ), periods as (
    select * from (values ('today', today), ('month', today - 29), ('all', '-infinity'::date)) p(period, start_day)
  ), per_tool as (
    select t.tool_id, greatest(t.visits_since, cutoff) as visits_since,
      case when t.results_since is not null then greatest(t.results_since, cutoff) end as results_since, (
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
  select jsonb_build_object('today', today, 'reset_at', cutoff, 'tools', coalesce(jsonb_agg(to_jsonb(per_tool)), '[]'::jsonb))
  into report from per_tool;
  return report;
end;
$$;
revoke all on function public.platform_tool_report() from public, anon, authenticated;
grant execute on function public.platform_tool_report() to authenticated;

commit;
