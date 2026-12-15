-- Fixes from Supabase's security advisor:
-- pin the search path on the trigger function, and make sure nobody
-- can call the trigger functions directly through the API.
alter function public.touch_updated_at() set search_path = '';
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
