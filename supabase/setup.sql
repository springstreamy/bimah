-- Bimah (bar mitzvah trainer): database setup.
-- Run once in the Supabase SQL Editor of the sax-practice project.
-- Everything is prefixed bm_ / bm-audio, so the saxophone app's tables and bucket are untouched.
-- Safe to re-run: tables use IF NOT EXISTS, policies and functions are dropped and recreated.

-- ───────────────────────── tables
create table if not exists public.bm_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9._-]{3,40}$'),
  full_name  text not null default '',
  created_at timestamptz not null default now()
);

-- A profile: one student + one tutor, with the student's reading.
create table if not exists public.bm_pairs (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.bm_users(id) on delete cascade,
  tutor_id     uuid not null references public.bm_users(id) on delete cascade,
  parashah     text not null default 'bereshit',      -- slug from parashot.js
  reading_from text,                                  -- 'chapter:verse'; null = start of the parashah
  reading_to   text,                                  -- 'chapter:verse'; null = end of the parashah
  bm_date      date,
  haftarah     boolean not null default false,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  unique (student_id, tutor_id),
  check (student_id <> tutor_id)
);

-- A lesson holds the tasks for the week that follows it.
create table if not exists public.bm_lessons (
  id          uuid primary key default gen_random_uuid(),
  pair_id     uuid not null references public.bm_pairs(id) on delete cascade,
  date        date not null,
  verses_from text,
  verses_to   text,
  new_taamim  text[] not null default '{}',
  notes       text not null default '',
  tasks       jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now()
);
create index if not exists bm_lessons_pair_date on public.bm_lessons (pair_id, date);

-- One row per practice round (self-reported or automatic). Deleting a row = "−1".
create table if not exists public.bm_logs (
  id         uuid primary key default gen_random_uuid(),
  pair_id    uuid not null references public.bm_pairs(id) on delete cascade,
  task_id    text not null,
  day        date not null,
  stage      text not null default 'manual',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists bm_logs_pair_day on public.bm_logs (pair_id, day);

-- Which learning stage each verse task has reached (listen → sing along → solo → scroll).
create table if not exists public.bm_task_state (
  pair_id    uuid not null references public.bm_pairs(id) on delete cascade,
  task_id    text not null,
  stage      text not null,
  mastered   text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (pair_id, task_id)
);

-- Recordings belong to the tutor, so one recording of a ta'am or verse serves all their students.
create table if not exists public.bm_tracks (
  tutor_id   uuid not null references public.bm_users(id) on delete cascade,
  key        text not null,     -- 'taam:<id>' | 'verse:<Book> <c>:<v>' | 'task:<task id>'
  path       text not null,     -- object path in the bm-audio bucket: '<tutor_id>/<file>'
  mime       text,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (tutor_id, key)
);

-- ───────────────────────── helper functions
-- Security definer (so policies don't recurse), kept in a private schema that the REST API does not expose.
-- bm_find_user stays in public on purpose: the app calls it to link a new profile.
create schema if not exists bm_private;
revoke all on schema bm_private from public, anon;
grant usage on schema bm_private to authenticated;

create or replace function bm_private.bm_is_member(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from bm_pairs where id = p and auth.uid() in (student_id, tutor_id));
$$;

-- true if the current user is tutor t, or one of t's students
create or replace function bm_private.bm_works_with(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = t or exists (select 1 from bm_pairs where tutor_id = t and student_id = auth.uid());
$$;

create or replace function bm_private.bm_is_partner(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from bm_pairs
                 where (student_id = auth.uid() and tutor_id = u) or (tutor_id = auth.uid() and student_id = u));
$$;

-- Look up one user by exact username (to link a new profile). Signed-in users only.
create or replace function public.bm_find_user(p_username text)
returns table (id uuid, username text, full_name text)
language sql stable security definer set search_path = public as $$
  select u.id, u.username, u.full_name from bm_users u
  where auth.uid() is not null and u.username = lower(trim(p_username));
$$;

-- For recordings: may the current user use this bm-audio object? Path = '<tutor_id>/<file>'.
-- Never fails on other buckets' paths (the uuid cast happens only when the folder looks like a uuid).
create or replace function bm_private.bm_audio_ok(bucket text, object_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when bucket <> 'bm-audio' then false
    when (storage.foldername(object_name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then bm_private.bm_works_with(((storage.foldername(object_name))[1])::uuid)
    else false
  end;
$$;

-- Only signed-in users may call the helper functions.
revoke all on function bm_private.bm_is_member(uuid), bm_private.bm_works_with(uuid), bm_private.bm_is_partner(uuid), public.bm_find_user(text), bm_private.bm_audio_ok(text, text) from public, anon;
grant execute on function bm_private.bm_is_member(uuid), bm_private.bm_works_with(uuid), bm_private.bm_is_partner(uuid), public.bm_find_user(text), bm_private.bm_audio_ok(text, text) to authenticated;

-- ───────────────────────── row level security
alter table public.bm_users      enable row level security;
alter table public.bm_pairs      enable row level security;
alter table public.bm_lessons    enable row level security;
alter table public.bm_logs       enable row level security;
alter table public.bm_task_state enable row level security;
alter table public.bm_tracks     enable row level security;

drop policy if exists bm_users_select on public.bm_users;
drop policy if exists bm_users_insert on public.bm_users;
drop policy if exists bm_users_update on public.bm_users;
create policy bm_users_select on public.bm_users for select to authenticated using (id = (select auth.uid()) or bm_private.bm_is_partner(id));
create policy bm_users_insert on public.bm_users for insert to authenticated with check (id = (select auth.uid()));
create policy bm_users_update on public.bm_users for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists bm_pairs_all on public.bm_pairs;
create policy bm_pairs_all on public.bm_pairs for all to authenticated
  using ((select auth.uid()) in (student_id, tutor_id)) with check ((select auth.uid()) in (student_id, tutor_id));

drop policy if exists bm_lessons_all on public.bm_lessons;
create policy bm_lessons_all on public.bm_lessons for all to authenticated
  using (bm_private.bm_is_member(pair_id)) with check (bm_private.bm_is_member(pair_id));

drop policy if exists bm_logs_all on public.bm_logs;
create policy bm_logs_all on public.bm_logs for all to authenticated
  using (bm_private.bm_is_member(pair_id)) with check (bm_private.bm_is_member(pair_id));

drop policy if exists bm_task_state_all on public.bm_task_state;
create policy bm_task_state_all on public.bm_task_state for all to authenticated
  using (bm_private.bm_is_member(pair_id)) with check (bm_private.bm_is_member(pair_id));

-- Lessons can be run on the tutor's or the student's device, so both may record.
drop policy if exists bm_tracks_all on public.bm_tracks;
create policy bm_tracks_all on public.bm_tracks for all to authenticated
  using (bm_private.bm_works_with(tutor_id)) with check (bm_private.bm_works_with(tutor_id));

-- ───────────────────────── storage: private bucket for recordings
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bm-audio', 'bm-audio', false, 20971520, array['audio/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "bm-audio read"   on storage.objects;
drop policy if exists "bm-audio insert" on storage.objects;
drop policy if exists "bm-audio update" on storage.objects;
drop policy if exists "bm-audio delete" on storage.objects;
create policy "bm-audio read"   on storage.objects for select to authenticated
  using (bm_private.bm_audio_ok(bucket_id, name));
create policy "bm-audio insert" on storage.objects for insert to authenticated
  with check (bm_private.bm_audio_ok(bucket_id, name));
create policy "bm-audio update" on storage.objects for update to authenticated
  using (bm_private.bm_audio_ok(bucket_id, name));
create policy "bm-audio delete" on storage.objects for delete to authenticated
  using (bm_private.bm_audio_ok(bucket_id, name));

-- ───────────────────────── live updates (tutor sees practice as it happens)
do $$
declare t text;
begin
  foreach t in array array['bm_logs', 'bm_lessons', 'bm_task_state', 'bm_tracks'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ───────────────────────── cleanup from the first version (helpers used to live in public)
drop function if exists public.bm_is_member(uuid), public.bm_works_with(uuid), public.bm_is_partner(uuid), public.bm_audio_ok(text, text);
