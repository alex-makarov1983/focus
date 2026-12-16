-- Focus 1.20: the Safe key kept in the account, so the Safe syncs like the rest of the data.
-- The Safe stays encrypted in focus_state.vault; this row holds the key that opens it.
-- Only the owner can read or change it (row level security). Turning off
-- "Keep the Safe key in my account" in Settings deletes the row.
create table if not exists public.focus_vault_keys (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kid text not null,
  k text not null,
  updated_at timestamptz not null default now()
);
alter table public.focus_vault_keys enable row level security;
revoke all on public.focus_vault_keys from anon;
grant select, insert, update, delete on public.focus_vault_keys to authenticated;
drop policy if exists "own key select" on public.focus_vault_keys;
drop policy if exists "own key insert" on public.focus_vault_keys;
drop policy if exists "own key update" on public.focus_vault_keys;
drop policy if exists "own key delete" on public.focus_vault_keys;
create policy "own key select" on public.focus_vault_keys for select to authenticated using (user_id = (select auth.uid()));
create policy "own key insert" on public.focus_vault_keys for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own key update" on public.focus_vault_keys for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own key delete" on public.focus_vault_keys for delete to authenticated using (user_id = (select auth.uid()));
