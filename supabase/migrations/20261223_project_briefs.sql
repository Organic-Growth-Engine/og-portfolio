create table public.project_briefs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  brand text not null check (char_length(brand) between 1 and 80),
  service text not null check (char_length(service) between 1 and 60),
  timeline text not null check (char_length(timeline) between 1 and 60),
  email text not null check (char_length(email) between 3 and 254),
  created_at timestamptz not null default now()
);
alter table public.project_briefs enable row level security;
revoke all on table public.project_briefs from anon, authenticated;
grant insert on table public.project_briefs to service_role;
