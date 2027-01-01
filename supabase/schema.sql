-- Project Management Dashboard (Kode Kilat Digital)
-- Supabase Auth Profiles + Full Workspace Database Sync Schema
-- Run this once in Supabase Dashboard -> SQL Editor

-- 1. User Profiles (linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  username text unique,
  full_name text not null,
  role text not null default 'Member',
  hours_per_day numeric(4, 1) not null default 8,
  color text not null default 'blue',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_name text;
begin
  default_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, email, username, full_name, role)
  values (
    new.id,
    new.email,
    regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9._-]', '', 'g'),
    default_name,
    'Member'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Shared Workspace State (Projects, Tasks, People, Docs metadata, Role Permissions)
create table if not exists public.workspace_state (
  id text primary key default 'default',
  workspace jsonb not null,
  people jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  tasks jsonb not null default '[]'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  role_permissions jsonb not null default '{}'::jsonb,
  notifications jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id)
);

alter table public.workspace_state enable row level security;

grant select, insert, update on public.workspace_state to authenticated;

drop policy if exists "workspace_state_select_authenticated" on public.workspace_state;
create policy "workspace_state_select_authenticated"
  on public.workspace_state
  for select
  to authenticated
  using (true);

drop policy if exists "workspace_state_insert_authenticated" on public.workspace_state;
create policy "workspace_state_insert_authenticated"
  on public.workspace_state
  for insert
  to authenticated
  with check (id = 'default');

drop policy if exists "workspace_state_update_authenticated" on public.workspace_state;
create policy "workspace_state_update_authenticated"
  on public.workspace_state
  for update
  to authenticated
  using (id = 'default')
  with check (id = 'default');

-- Enable Realtime sync for workspace_state
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'workspace_state'
  ) then
    alter publication supabase_realtime add table public.workspace_state;
  end if;
end $$;

-- 3. Private Storage Bucket for Project Docs (Excel, Word, PPT, PDF, Images)
insert into storage.buckets (id, name, public)
values ('project-docs', 'project-docs', false)
on conflict (id) do nothing;

-- Storage upsert requires SELECT + INSERT + UPDATE; delete requires DELETE
drop policy if exists "project_docs_select_authenticated" on storage.objects;
create policy "project_docs_select_authenticated"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'project-docs');

drop policy if exists "project_docs_insert_authenticated" on storage.objects;
create policy "project_docs_insert_authenticated"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'project-docs');

drop policy if exists "project_docs_update_authenticated" on storage.objects;
create policy "project_docs_update_authenticated"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'project-docs')
  with check (bucket_id = 'project-docs');

drop policy if exists "project_docs_delete_authenticated" on storage.objects;
create policy "project_docs_delete_authenticated"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'project-docs');
