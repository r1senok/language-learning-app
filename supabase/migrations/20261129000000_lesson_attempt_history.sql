begin;

-- Keep the legacy completion and best-score rows authoritative for older clients.
-- Historical best scores are not evidence of a known number of attempts.
create table public.lesson_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null check (lesson_id ~ '^[a-z0-9-]{1,80}$'),
  attempt_id uuid not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'
    and snapshot ? 'id' and snapshot->>'id' = attempt_id::text),
  primary key (user_id, lesson_id, attempt_id)
);

alter table public.lesson_attempts enable row level security;
revoke all on public.lesson_attempts from public, anon, authenticated;
grant select, insert on public.lesson_attempts to authenticated;

create policy own_lesson_attempts_read on public.lesson_attempts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy own_lesson_attempts_insert on public.lesson_attempts for insert to authenticated
  with check ((select auth.uid()) = user_id);

commit;
