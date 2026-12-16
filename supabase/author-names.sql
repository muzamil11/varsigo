-- Public author names, without exposing the users table.
-- Safe to run at any time: it only adds things. Run before author-privacy.sql.

-- Only decides whether a post is labelled "Admin". It grants nothing: the Edge
-- Functions check the admin's verified email themselves.
alter table users add column if not exists is_admin boolean not null default false;

-- Set it once for the admin account:
--   update users set is_admin = true where lower(email) = lower('<ADMIN_EMAIL>');

-- Names for published posts that were not made anonymously. Anonymous,
-- unpublished and unknown ids are left out of the result.
create or replace function public.public_author_names(source text, ids uuid[])
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         case when u.is_admin then 'Admin' else coalesce(nullif(btrim(u.name), ''), 'NED student') end
  from (
    select r.id, r.user_id from public.reviews r
      where source = 'reviews' and r.id = any (ids) and r.approved and r.is_anonymous is false
    union all
    select q.id, q.user_id from public.questions q
      where source = 'questions' and q.id = any (ids) and q.status = 'active' and q.is_anonymous is false
    union all
    select a.id, a.user_id from public.answers a
      where source = 'answers' and a.id = any (ids) and a.status = 'active' and a.is_anonymous is false
    union all
    select f.id, f.user_id from public.uploads f
      where source = 'uploads' and f.id = any (ids) and f.approved
  ) p
  left join public.users u on u.id = p.user_id;
$$;

revoke all on function public.public_author_names(text, uuid[]) from public;
grant execute on function public.public_author_names(text, uuid[]) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
