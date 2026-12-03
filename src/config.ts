// Chaves públicas do Supabase (podem ficar no frontend: a segurança é feita pelas políticas RLS).
// Nunca coloque a service_role key aqui.
export const SUPABASE_URL = 'https://wlriqrklkpiqpbvbjxtd.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indscmlxcmtsa3BpcXBidmJqeHRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNjA4MzEsImV4cCI6MjExMTgzNjgzMX0.yLm-1fO5c4xePMYnNZacOnItiSvQmAbk4YSH-0iNhs8';

export const IMAGE_BUCKET = 'images';

// Intervalo para atualizar o catálogo sozinho (preços e disponibilidade).
export const CATALOG_REFRESH_MS = 60_000;
export const ORDERS_REFRESH_MS = 30_000;
