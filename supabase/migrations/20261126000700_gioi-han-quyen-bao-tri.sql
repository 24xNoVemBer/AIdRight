-- PostgreSQL 17 adds MAINTAIN to Supabase's existing ALL table grants.
revoke maintain on table
  public.orgs,
  public.instructors,
  public.classes,
  public.students,
  public.class_sessions,
  public.stations,
  public.turn_results,
  public.consents
from public, anon, authenticated;
