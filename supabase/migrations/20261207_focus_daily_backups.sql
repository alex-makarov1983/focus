-- Focus 1.19: one backup a day of each user's data, kept 30 days.
-- The backup of a day is the state just before that day's first change, so a bad change can always be undone
-- by restoring the same day. Written by a trigger: it also covers changes made by the Claude connector.
create table if not exists public.focus_backups (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  data jsonb not null,
  vault jsonb,
  version bigint,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.focus_backups enable row level security;
drop policy if exists "focus_backups owner select" on public.focus_backups;
create policy "focus_backups owner select" on public.focus_backups for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete, truncate on public.focus_backups from anon, authenticated;

create or replace function public.focus_backup_before_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.data is distinct from new.data or old.vault is distinct from new.vault then
    begin
      insert into public.focus_backups (user_id, day, data, vault, version)
      values (old.user_id, (now() at time zone 'utc')::date, old.data, old.vault, old.version)
      on conflict (user_id, day) do nothing;
      delete from public.focus_backups where user_id = old.user_id and day < (now() at time zone 'utc')::date - 30;
    exception when others then
      raise warning 'focus backup skipped: %', sqlerrm; -- a backup problem never blocks a save
    end;
  end if;
  return new;
end $$;
revoke execute on function public.focus_backup_before_change() from public, anon, authenticated;

drop trigger if exists focus_backup_before_change on public.focus_state;
create trigger focus_backup_before_change before update on public.focus_state
  for each row execute function public.focus_backup_before_change();
