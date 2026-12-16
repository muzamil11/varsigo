-- Makes names, emails and authorship private. Run only after:
-- 1. author-names.sql has run.
-- 2. The Edge Functions with myActivity, myPendingReviews and listSubmitters
--    are deployed, and the web app that uses them is live.
-- Mobile builds older than this file can no longer load teacher reviews or
-- Q&A, and show every uploader as "Anonymous".
--
-- The Edge Functions and the Supabase dashboard still see everything.

-- Profiles, and who voted for or reported what.
drop policy if exists "public read users" on users;
drop policy if exists "public read question votes" on question_votes;
drop policy if exists "public read answer votes" on answer_votes;
drop policy if exists "public read question reports" on question_reports;
drop policy if exists "public read answer reports" on answer_reports;

-- Hide the author column and keep the rest readable. A column added to one of
-- these tables later stays private until it is granted too.
-- uploads.user_id stays: uploads are never anonymous, and the id is already
-- part of each file's address.
do $$
declare
  target record;
  readable text;
begin
  for target in
    select * from (values
      ('reviews', 'user_id'),
      ('questions', 'user_id'),
      ('answers', 'user_id'),
      ('important_links', 'user_id'),
      ('teacher_suggestions', 'suggested_by')
    ) as t (table_name, private_column)
  loop
    select string_agg(quote_ident(c.column_name), ', ') into readable
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = target.table_name
      and c.column_name <> target.private_column;
    execute format('revoke select on public.%I from anon, authenticated', target.table_name);
    execute format('grant select (%s) on public.%I to anon, authenticated', readable, target.table_name);
  end loop;
end
$$;

notify pgrst, 'reload schema';

-- To undo:
--   create policy "public read users" on users for select using (true);
--   create policy "public read question votes" on question_votes for select using (true);
--   create policy "public read answer votes" on answer_votes for select using (true);
--   create policy "public read question reports" on question_reports for select using (true);
--   create policy "public read answer reports" on answer_reports for select using (true);
--   grant select on reviews, questions, answers, important_links, teacher_suggestions to anon, authenticated;
