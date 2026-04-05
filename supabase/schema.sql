-- Supabase Dashboard → SQL Editor → New query → 전체 실행

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;

drop policy if exists "posts_select_public" on public.posts;
drop policy if exists "posts_insert_authenticated" on public.posts;
drop policy if exists "posts_update_authenticated" on public.posts;
drop policy if exists "posts_delete_authenticated" on public.posts;

create policy "posts_select_public"
  on public.posts for select
  using (true);

create policy "posts_insert_authenticated"
  on public.posts for insert
  to authenticated
  with check (true);

create policy "posts_update_authenticated"
  on public.posts for update
  to authenticated
  using (true)
  with check (true);

create policy "posts_delete_authenticated"
  on public.posts for delete
  to authenticated
  using (true);
