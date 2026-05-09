create table if not exists public.app_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.set_app_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_state_set_updated_at on public.app_state;
create trigger app_state_set_updated_at
before update on public.app_state
for each row
execute function public.set_app_state_updated_at();

alter table public.app_state enable row level security;

-- Service role bypasses RLS.
-- Keep public (anon/authenticated) access blocked by leaving policies absent.
drop policy if exists "Public read app_state" on public.app_state;
drop policy if exists "Public insert app_state" on public.app_state;
drop policy if exists "Public update app_state" on public.app_state;
