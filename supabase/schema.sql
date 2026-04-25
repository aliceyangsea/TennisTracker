create table if not exists public.matches (
  id uuid primary key,
  match_title text not null,
  player_name text not null,
  opponent_name text not null,
  match_date date not null,
  stats jsonb not null,
  notes jsonb not null,
  summary text not null,
  created_at timestamptz not null default now()
);

alter table public.matches enable row level security;

create policy "Allow anonymous read for demo"
on public.matches
for select
to anon
using (true);

create policy "Allow anonymous insert for demo"
on public.matches
for insert
to anon
with check (true);

create policy "Allow anonymous delete for demo"
on public.matches
for delete
to anon
using (true);
