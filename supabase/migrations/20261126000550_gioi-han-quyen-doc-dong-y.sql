-- Supabase grants EXECUTE directly to anon in addition to the PostgreSQL PUBLIC default.
revoke execute on function public.has_research_consent(uuid) from public, anon;
