-- Removes direct public writes to important_links and moderation_settings.
-- Both are now written by the admin-action and community-action Edge Functions,
-- which use the service-role key after verifying the Firebase ID token.
-- Public reads are unchanged.
--
-- Run only once every installed mobile build sends these writes through the
-- functions (src/features/links/api.ts, src/features/settings/api.ts). Older
-- builds write to the tables directly and would lose those features.

drop policy if exists "public insert important links" on important_links;
drop policy if exists "public update important links" on important_links;
drop policy if exists "public delete important links" on important_links;
drop policy if exists "public update moderation settings" on moderation_settings;

-- To undo:
--   create policy "public insert important links" on important_links for insert with check (true);
--   create policy "public update important links" on important_links for update using (true) with check (true);
--   create policy "public delete important links" on important_links for delete using (true);
--   create policy "public update moderation settings" on moderation_settings for update using (true) with check (true);
