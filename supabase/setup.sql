-- Bimah (bar mitzvah practice notebook): database setup.
-- One account = one student's notebook. The student and the tutor use it together, with one login.
--
-- Run against the sax-practice project (safe to re-run):
--   supabase db query --remote=ymvbwvdrtqsryexovwhy --yes -f supabase/setup.sql
-- Everything is prefixed bm_ / bm-audio, so the saxophone app's tables and bucket are untouched.

-- ───────────────────────── remove the earlier student/tutor design (it held only test data)
drop table if exists public.bm_pairs, public.bm_users cascade;
drop schema if exists bm_private cascade;
drop function if exists public.bm_find_user(text), public.bm_is_member(uuid), public.bm_works_with(uuid),
  public.bm_is_partner(uuid), public.bm_audio_ok(text, text);
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'bm_lessons' and column_name = 'pair_id') then
    drop table public.bm_lessons, public.bm_logs, public.bm_task_state, public.bm_tracks cascade;
  end if;
end $$;

-- ───────────────────────── tables (every row belongs to the signed-in account)
-- The notebook's settings: whose it is and what they read.
create table if not exists public.bm_books (
  user_id      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name         text not null default '',
  parashah     text not null default 'bereshit',   -- slug from parashot.js
  reading_from text,                               -- 'chapter:verse'; null = start of the parashah
  reading_to   text,                               -- 'chapter:verse'; null = end of the parashah
  bm_date      date,
  haftarah     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Phrases: ta'amim recorded as they are sung together, e.g. [{"id": "x1", "taamim": ["mercha","tipcha","munach","etnachta"]}]
alter table public.bm_books add column if not exists taam_groups jsonb not null default '[]'::jsonb;

-- A lesson holds the tasks for the week that follows it.
create table if not exists public.bm_lessons (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date        date not null,
  verses_from text,
  verses_to   text,
  new_taamim  text[] not null default '{}',
  notes       text not null default '',
  tasks       jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now()
);
create index if not exists bm_lessons_user_date on public.bm_lessons (user_id, date);

-- One row per practice round. Deleting a row = "−1".
create table if not exists public.bm_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id    text not null,
  day        date not null,
  stage      text not null default 'manual',
  created_at timestamptz not null default now()
);
create index if not exists bm_logs_user_day on public.bm_logs (user_id, day);
-- the verse a round belongs to ('chapter:verse'), for verse tasks practiced verse by verse
alter table public.bm_logs add column if not exists verse text;

-- How far each verse task has got (listen → sing along → solo → scroll).
create table if not exists public.bm_task_state (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id    text not null,
  stage      text not null,
  mastered   text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

-- Recordings made or uploaded in the lessons.
create table if not exists public.bm_tracks (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key        text not null,     -- 'taam:<id>' | 'verse:<Book> <c>:<v>' | 'task:<task id>'
  path       text not null,     -- object path in the bm-audio bucket: '<user_id>/<file>'
  mime       text,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- ───────────────────────── row level security: you see only your own notebook
do $$
declare t text;
begin
  foreach t in array array['bm_books', 'bm_lessons', 'bm_logs', 'bm_task_state', 'bm_tracks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ───────────────────────── storage: private bucket, one folder per account
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bm-audio', 'bm-audio', false, 20971520, array['audio/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "bm-audio read"   on storage.objects;
drop policy if exists "bm-audio insert" on storage.objects;
drop policy if exists "bm-audio update" on storage.objects;
drop policy if exists "bm-audio delete" on storage.objects;
-- folder name compared as text: never fails on other buckets' paths
create policy "bm-audio read"   on storage.objects for select to authenticated
  using (bucket_id = 'bm-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bm-audio insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'bm-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bm-audio update" on storage.objects for update to authenticated
  using (bucket_id = 'bm-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bm-audio delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bm-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ───────────────────────── live updates (two devices in the lesson stay in sync)
do $$
declare t text;
begin
  foreach t in array array['bm_books', 'bm_logs', 'bm_lessons', 'bm_task_state', 'bm_tracks'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
