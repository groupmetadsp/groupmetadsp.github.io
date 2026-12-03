create table if not exists public.platform_design_catalog (
  id integer primary key check (id = 1),
  settings jsonb not null check (
    jsonb_typeof(settings -> 'disciplines') is not distinct from 'array'
    and jsonb_typeof(settings -> 'assignments') is not distinct from 'object'
  ),
  revision integer not null check (revision > 0)
);

alter table public.platform_design_catalog enable row level security;
revoke all on public.platform_design_catalog from public, anon, authenticated;
grant select on public.platform_design_catalog to anon, authenticated;
drop policy if exists design_catalog_public_read on public.platform_design_catalog;
create policy design_catalog_public_read on public.platform_design_catalog
  for select to anon, authenticated using (true);

create or replace function public.platform_save_design_catalog(
  expected_revision integer, new_settings jsonb
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare next_revision integer;
begin
  if not exists (select 1 from public.platform_tool_admins where user_id = auth.uid()) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;

  if expected_revision = 0 then
    insert into public.platform_design_catalog values (1, new_settings, 1)
    on conflict (id) do nothing returning revision into next_revision;
  else
    update public.platform_design_catalog
      set settings = new_settings, revision = revision + 1
      where id = 1 and revision = expected_revision
      returning revision into next_revision;
  end if;

  if next_revision is null then
    raise sqlstate 'PT409' using message = 'Catalog changed. Reload before saving.';
  end if;
  return next_revision;
end;
$$;
revoke all on function public.platform_save_design_catalog(integer,jsonb) from public, anon;
grant execute on function public.platform_save_design_catalog(integer,jsonb) to authenticated;

create or replace function public.platform_check_design_admin() returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.platform_tool_admins where user_id = auth.uid()) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;
  return true;
end;
$$;
revoke all on function public.platform_check_design_admin() from public, anon;
grant execute on function public.platform_check_design_admin() to authenticated;
