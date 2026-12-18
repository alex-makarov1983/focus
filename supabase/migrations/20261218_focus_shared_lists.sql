-- Focus 1.23: shared lists. A list belongs to its owner; members are named by email.
-- Anyone signed in with a member's email (or the owner) can read the list and add, tick, edit and delete its items.
create table if not exists public.shared_lists (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null check (length(name) between 1 and 100),
  created_at timestamptz not null default now()
);
create table if not exists public.shared_list_members (
  list_id  uuid not null references public.shared_lists(id) on delete cascade,
  email    text not null check (email = lower(email) and position('@' in email) > 1),
  added_at timestamptz not null default now(),
  primary key (list_id, email)
);
create table if not exists public.shared_items (
  id            text primary key check (length(id) between 3 and 64),
  list_id       uuid not null references public.shared_lists(id) on delete cascade,
  title         text not null default '' check (length(title) <= 1000),
  notes         text not null default '' check (length(notes) <= 10000),
  due           date,
  done          boolean not null default false,
  sort          double precision not null default 0,
  deleted       boolean not null default false,
  created_email text,
  updated_email text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists shared_items_list on public.shared_items (list_id, updated_at);
create index if not exists shared_members_email on public.shared_list_members (email);

create or replace function public.focus_my_email() returns text
  language sql stable set search_path = '' as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.focus_can_use_list(l uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shared_lists s where s.id = l and s.owner_id = auth.uid())
      or exists (select 1 from public.shared_list_members m where m.list_id = l and m.email = public.focus_my_email() and m.email <> '')
$$;
create or replace function public.focus_owns_list(l uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shared_lists s where s.id = l and s.owner_id = auth.uid())
$$;
revoke all on function public.focus_can_use_list(uuid), public.focus_owns_list(uuid) from public, anon;
grant execute on function public.focus_can_use_list(uuid), public.focus_owns_list(uuid), public.focus_my_email() to authenticated;

-- stamp who changed an item and when, whatever the client sends
create or replace function public.focus_item_stamp() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_email := public.focus_my_email();
  if tg_op = 'INSERT' then new.created_email := public.focus_my_email(); new.created_at := now();
  else new.created_email := old.created_email; new.created_at := old.created_at; new.list_id := old.list_id; end if;
  return new;
end $$;
drop trigger if exists focus_item_stamp on public.shared_items;
create trigger focus_item_stamp before insert or update on public.shared_items for each row execute function public.focus_item_stamp();

alter table public.shared_lists enable row level security;
alter table public.shared_list_members enable row level security;
alter table public.shared_items enable row level security;

drop policy if exists "shared_lists read" on public.shared_lists;
drop policy if exists "shared_lists create" on public.shared_lists;
drop policy if exists "shared_lists owner update" on public.shared_lists;
drop policy if exists "shared_lists owner delete" on public.shared_lists;
create policy "shared_lists read" on public.shared_lists for select to authenticated using (public.focus_can_use_list(id));
create policy "shared_lists create" on public.shared_lists for insert to authenticated with check (owner_id = auth.uid());
create policy "shared_lists owner update" on public.shared_lists for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "shared_lists owner delete" on public.shared_lists for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "members read" on public.shared_list_members;
drop policy if exists "members owner add" on public.shared_list_members;
drop policy if exists "members remove" on public.shared_list_members;
create policy "members read" on public.shared_list_members for select to authenticated using (public.focus_can_use_list(list_id));
create policy "members owner add" on public.shared_list_members for insert to authenticated with check (public.focus_owns_list(list_id));
-- the owner removes anyone; a member can leave
create policy "members remove" on public.shared_list_members for delete to authenticated using (public.focus_owns_list(list_id) or email = public.focus_my_email());

drop policy if exists "items read" on public.shared_items;
drop policy if exists "items add" on public.shared_items;
drop policy if exists "items change" on public.shared_items;
drop policy if exists "items delete" on public.shared_items;
create policy "items read" on public.shared_items for select to authenticated using (public.focus_can_use_list(list_id));
create policy "items add" on public.shared_items for insert to authenticated with check (public.focus_can_use_list(list_id));
create policy "items change" on public.shared_items for update to authenticated using (public.focus_can_use_list(list_id)) with check (public.focus_can_use_list(list_id));
create policy "items delete" on public.shared_items for delete to authenticated using (public.focus_can_use_list(list_id));

revoke all on public.shared_lists, public.shared_list_members, public.shared_items from anon;
grant select, insert, update, delete on public.shared_lists, public.shared_list_members, public.shared_items to authenticated;
