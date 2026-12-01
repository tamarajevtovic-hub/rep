-- REP: ekipe i zajedničko svetilište
-- Nalepi ceo ovaj fajl u Supabase: SQL Editor -> New query -> Run.
-- Može da se pokrene više puta (bezbedno).

-- ---------- tabele ----------

create table if not exists public.crews (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  companion text not null default 'macka',
  companion_name text not null default '' check (char_length(companion_name) <= 40),
  animals jsonb not null default '[]'::jsonb,
  crew_id uuid references public.crews (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  status text not null check (status in ('planned', 'done')),
  kind text not null,
  title text not null default '',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists workouts_user_date on public.workouts (user_id, date);

create table if not exists public.pokes (
  id bigint generated always as identity primary key,
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  message text not null check (char_length(message) <= 200),
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists pokes_to on public.pokes (to_user, seen);

-- ---------- pomoćne funkcije ----------

-- Ekipa ulogovanog korisnika (security definer da izbegne rekurziju u pravilima).
create or replace function public.my_crew() returns uuid
language sql stable security definer set search_path = public as $$
  select crew_id from public.profiles where id = auth.uid()
$$;

create or replace function public.same_crew(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles me join public.profiles o on o.crew_id = me.crew_id
    where me.id = auth.uid() and o.id = other and me.crew_id is not null
  )
$$;

-- Napravi ekipu sa nasumičnim kodom i uđi u nju. Vraća kod.
create or replace function public.create_crew(crew_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  new_code text;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  loop
    new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when char_length(new_code) = 6 and not exists (select 1 from crews where code = new_code);
  end loop;
  insert into crews (code, name, created_by) values (new_code, coalesce(nullif(trim(crew_name), ''), 'Ekipa'), auth.uid())
    returning id into new_id;
  insert into profiles (id, crew_id) values (auth.uid(), new_id)
    on conflict (id) do update set crew_id = excluded.crew_id, updated_at = now();
  return new_code;
end $$;

-- Pridruži se ekipi po kodu. Vraća ime ekipe ili grešku ako kod ne postoji.
create or replace function public.join_crew(crew_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  c crews%rowtype;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into c from crews where code = upper(trim(crew_code));
  if not found then raise exception 'crew not found'; end if;
  if (select count(*) from profiles where crew_id = c.id) >= 30 then raise exception 'crew full'; end if;
  insert into profiles (id, crew_id) values (auth.uid(), c.id)
    on conflict (id) do update set crew_id = excluded.crew_id, updated_at = now();
  return c.name;
end $$;

create or replace function public.leave_crew() returns void
language sql security definer set search_path = public as $$
  update profiles set crew_id = null, updated_at = now() where id = auth.uid()
$$;

revoke all on function public.create_crew(text), public.join_crew(text), public.leave_crew() from public, anon;
grant execute on function public.create_crew(text), public.join_crew(text), public.leave_crew() to authenticated;
grant execute on function public.my_crew(), public.same_crew(uuid) to authenticated;

-- ---------- pravila pristupa (Row Level Security) ----------

alter table public.crews enable row level security;
alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.pokes enable row level security;

drop policy if exists crews_read on public.crews;
create policy crews_read on public.crews for select to authenticated
  using (id = public.my_crew());

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or (crew_id is not null and crew_id = public.my_crew()));

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid() and crew_id is null);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and crew_id is not distinct from public.my_crew());

drop policy if exists workouts_read on public.workouts;
create policy workouts_read on public.workouts for select to authenticated
  using (user_id = auth.uid() or public.same_crew(user_id));

drop policy if exists workouts_write on public.workouts;
create policy workouts_write on public.workouts for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists pokes_read on public.pokes;
create policy pokes_read on public.pokes for select to authenticated
  using (to_user = auth.uid() or from_user = auth.uid());

drop policy if exists pokes_send on public.pokes;
create policy pokes_send on public.pokes for insert to authenticated
  with check (from_user = auth.uid() and to_user <> auth.uid() and public.same_crew(to_user));

drop policy if exists pokes_seen on public.pokes;
create policy pokes_seen on public.pokes for update to authenticated
  using (to_user = auth.uid())
  with check (to_user = auth.uid());

grant select, insert, update on public.profiles to authenticated;
grant select on public.crews to authenticated;
grant select, insert, update, delete on public.workouts to authenticated;
grant select, insert, update on public.pokes to authenticated;
