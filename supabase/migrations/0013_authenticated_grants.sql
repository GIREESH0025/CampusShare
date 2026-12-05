-- Ensure authenticated role has explicit table privileges (RLS enforces row checks)

grant usage on schema public to anon, authenticated;

grant select on public.app_settings to anon, authenticated;
grant insert, update, delete on public.app_settings to authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant select on public.conversations to authenticated;
grant select on public.offers to authenticated;
grant select, insert on public.messages to authenticated;
grant select on public.reviews to authenticated;
grant select, insert, update, delete on public.wanted_posts to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.reports to authenticated;
