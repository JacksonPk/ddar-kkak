-- Supabase Dashboard → SQL Editor → New query → 전체 실행

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  created_at timestamptz not null default now()
);

-- Community: author (required for new writes; existing rows may remain null)
alter table public.posts
  add column if not exists author_id uuid references auth.users(id);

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
  with check (
    author_id = auth.uid()
    and exists(
      select 1
      from auth.users u
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
    )
  );

create policy "posts_update_authenticated"
  on public.posts for update
  to authenticated
  using (author_id = auth.uid())
  with check (
    author_id = auth.uid()
    and exists(
      select 1
      from auth.users u
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
    )
  );

create policy "posts_delete_authenticated"
  on public.posts for delete
  to authenticated
  using (author_id = auth.uid());

-- Comments (guest, supports replies via parent_id)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  guest_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_post_id_created_at_idx
  on public.comments(post_id, created_at);

create index if not exists comments_parent_id_idx
  on public.comments(parent_id);

alter table public.comments enable row level security;

drop policy if exists "comments_select_public" on public.comments;
drop policy if exists "comments_insert_public" on public.comments;

create policy "comments_select_public"
  on public.comments for select
  using (true);

-- Allow anyone (anon + authenticated) to write a guest comment
create policy "comments_insert_public"
  on public.comments for insert
  with check (
    length(trim(guest_name)) > 0
    and length(trim(content)) > 0
  );

-- Likes (authenticated only, 1 like per user per post)
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_likes enable row level security;

drop policy if exists "post_likes_select_public" on public.post_likes;
drop policy if exists "post_likes_insert_authenticated" on public.post_likes;
drop policy if exists "post_likes_delete_authenticated" on public.post_likes;

create policy "post_likes_select_public"
  on public.post_likes for select
  using (true);

create policy "post_likes_insert_authenticated"
  on public.post_likes for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "post_likes_delete_authenticated"
  on public.post_likes for delete
  to authenticated
  using (user_id = auth.uid());

-- Storage bucket for post images
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "post_images_public_read" on storage.objects;
drop policy if exists "post_images_authenticated_upload" on storage.objects;

-- Public read for images
create policy "post_images_public_read"
  on storage.objects for select
  using (bucket_id = 'post-images');

-- Only email-verified authenticated users can upload into this bucket
create policy "post_images_authenticated_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and exists(
      select 1
      from auth.users u
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
    )
  );
