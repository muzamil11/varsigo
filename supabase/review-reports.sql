-- One report per student per review. Only the Edge Functions use this table.
-- It needs its own id: with (review_id, user_id) as the primary key, the API
-- treats it as a second link between reviews and users, and every query that
-- reads reviews together with users(...) fails as ambiguous.
create table if not exists review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references reviews(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (review_id, user_id)
);
create index if not exists review_reports_user_idx on review_reports (user_id);
alter table review_reports enable row level security;
revoke all on review_reports from anon, authenticated;
grant all on review_reports to service_role;
