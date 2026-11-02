-- Yönetim panelinin (Payload) tabloları ayrı bir şemada durur. Supabase'in veri API'si yalnızca "public"
-- şemasını dışarıya açar; bu şemaya yalnızca sunucudaki Payload bağlantısı (postgres rolü) erişir.
create schema if not exists payload;
revoke all on schema payload from anon, authenticated;
