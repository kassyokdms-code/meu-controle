-- Meu Controle: isolated database schema. Never run this against Entre Nós.
create extension if not exists pgcrypto;

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  description text not null check (char_length(description) between 1 and 100),
  kind text not null check (kind in ('income','expense')),
  amount numeric(12,2) not null check (amount > 0),
  category text not null default 'Outros',
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.finance_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(owner_id, viewer_id),
  check(owner_id <> viewer_id)
);

create table if not exists public.shopping_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Mercado do casal',
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.shopping_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shopping_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  unique(space_id,user_id)
);

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shopping_spaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  quantity text not null default '1',
  category text not null default 'Outros',
  checked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.finance_transactions enable row level security;
alter table public.finance_shares enable row level security;
alter table public.shopping_spaces enable row level security;
alter table public.shopping_members enable row level security;
alter table public.shopping_items enable row level security;

drop policy if exists "finance owner or shared viewer reads" on public.finance_transactions;
create policy "finance owner or shared viewer reads" on public.finance_transactions for select to authenticated
using (owner_id = (select auth.uid()) or exists (
  select 1 from public.finance_shares s where s.owner_id = finance_transactions.owner_id and s.viewer_id = (select auth.uid())
));
drop policy if exists "finance owner inserts" on public.finance_transactions;
create policy "finance owner inserts" on public.finance_transactions for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "finance owner updates" on public.finance_transactions;
create policy "finance owner updates" on public.finance_transactions for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "finance owner deletes" on public.finance_transactions;
create policy "finance owner deletes" on public.finance_transactions for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "finance shares visible to parties" on public.finance_shares;
create policy "finance shares visible to parties" on public.finance_shares for select to authenticated using (owner_id = (select auth.uid()) or viewer_id = (select auth.uid()));
drop policy if exists "owner manages finance shares" on public.finance_shares;
create policy "owner manages finance shares" on public.finance_shares for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "members read spaces" on public.shopping_spaces;
create policy "members read spaces" on public.shopping_spaces for select to authenticated using (exists(select 1 from public.shopping_members m where m.space_id = id and m.user_id = (select auth.uid())));
drop policy if exists "owner creates spaces" on public.shopping_spaces;
create policy "owner creates spaces" on public.shopping_spaces for insert to authenticated with check (created_by = (select auth.uid()));
drop policy if exists "owner updates spaces" on public.shopping_spaces;
create policy "owner updates spaces" on public.shopping_spaces for update to authenticated using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));

drop policy if exists "members see memberships" on public.shopping_members;
create policy "members see memberships" on public.shopping_members for select to authenticated using (exists(select 1 from public.shopping_members mine where mine.space_id = shopping_members.space_id and mine.user_id = (select auth.uid())));
drop policy if exists "users add themselves to new space" on public.shopping_members;
create policy "users add themselves to new space" on public.shopping_members for insert to authenticated with check (user_id = (select auth.uid()) and exists(select 1 from public.shopping_spaces s where s.id = space_id and s.created_by = (select auth.uid())));

drop policy if exists "members read items" on public.shopping_items;
create policy "members read items" on public.shopping_items for select to authenticated using (exists(select 1 from public.shopping_members m where m.space_id = shopping_items.space_id and m.user_id = (select auth.uid())));
drop policy if exists "members add items" on public.shopping_items;
create policy "members add items" on public.shopping_items for insert to authenticated with check (created_by = (select auth.uid()) and exists(select 1 from public.shopping_members m where m.space_id = shopping_items.space_id and m.user_id = (select auth.uid())));
drop policy if exists "members update items" on public.shopping_items;
create policy "members update items" on public.shopping_items for update to authenticated using (exists(select 1 from public.shopping_members m where m.space_id = shopping_items.space_id and m.user_id = (select auth.uid()))) with check (exists(select 1 from public.shopping_members m where m.space_id = shopping_items.space_id and m.user_id = (select auth.uid())));
drop policy if exists "members delete items" on public.shopping_items;
create policy "members delete items" on public.shopping_items for delete to authenticated using (exists(select 1 from public.shopping_members m where m.space_id = shopping_items.space_id and m.user_id = (select auth.uid())));

create or replace function public.join_shopping_space(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space_id uuid;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Acesso não autenticado.';
  end if;
  select s.id into v_space_id
  from public.shopping_spaces s
  where upper(s.invite_code) = upper(trim(p_invite_code));
  if v_space_id is null then
    raise exception 'Código não encontrado.';
  end if;
  insert into public.shopping_members(space_id,user_id,role)
  values(v_space_id,v_user_id,'member')
  on conflict(space_id,user_id) do nothing;
  return v_space_id;
end;
$$;
revoke all on function public.join_shopping_space(text) from public;
revoke all on function public.join_shopping_space(text) from anon;
grant execute on function public.join_shopping_space(text) to authenticated;

grant select, insert, update, delete on public.finance_transactions to authenticated;
grant select on public.finance_shares to authenticated;
grant insert, update, delete on public.finance_shares to authenticated;
grant select, insert, update on public.shopping_spaces to authenticated;
grant select, insert on public.shopping_members to authenticated;
grant select, insert, update, delete on public.shopping_items to authenticated;
