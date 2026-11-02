-- The admin panel's (Payload) tables live in their own schema. Supabase's Data API only exposes the "public"
-- schema; only the server-side Payload connection (postgres role) reaches this one.
create schema if not exists payload;
revoke all on schema payload from anon, authenticated;
