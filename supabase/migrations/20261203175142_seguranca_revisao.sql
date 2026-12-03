-- Revisão de segurança (03/12/2026)
-- Já aplicada no projeto Supabase "Vaca Trem". Guardada aqui como registro.
-- As migrações anteriores (schema_inicial, funcao_pedido_seguro,
-- funcoes_permissao_privadas, nota_google) estão no histórico do Supabase.

-- 1) Links e imagens só aceitam https:// (bloqueia javascript: e afins)
alter table public.store_settings
  add constraint store_settings_maps_url_https check (maps_url is null or maps_url = '' or maps_url ~* '^https://'),
  add constraint store_settings_google_url_https check (google_url is null or google_url = '' or google_url ~* '^https://'),
  add constraint store_settings_logo_url_https check (logo_url is null or logo_url = '' or logo_url ~* '^https://'),
  add constraint store_settings_banner_url_https check (banner_url is null or banner_url = '' or banner_url ~* '^https://'),
  add constraint store_settings_instagram_safe check (instagram is null or instagram !~ ':' or instagram ~* '^https://'),
  add constraint store_settings_facebook_safe check (facebook is null or facebook !~ ':' or facebook ~* '^https://');
alter table public.products
  add constraint products_image_url_https check (image_url is null or image_url = '' or image_url ~* '^https://');

-- 2) Ninguém muda o próprio acesso e a loja nunca fica sem administrador
create or replace function private.guard_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and old.id = auth.uid() then
      raise exception 'NAO_PODE_MUDAR_PROPRIO_ACESSO' using errcode = 'P0001';
    end if;
    if old.role = 'admin' and new.role <> 'admin'
       and not exists (select 1 from public.profiles where role = 'admin' and id <> old.id) then
      raise exception 'PRECISA_DE_UM_ADMIN' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.guard_profile_role() from public, anon, authenticated;
drop trigger if exists t_profiles_guard_role on public.profiles;
create trigger t_profiles_guard_role before update on public.profiles
  for each row execute function private.guard_profile_role();

-- 3) Visitante anônimo sem nenhuma permissão de escrita
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon;

-- 4) Equipe consegue apagar fotos antigas (apagar exige enxergar o arquivo)
drop policy if exists images_staff_select on storage.objects;
create policy images_staff_select on storage.objects for select to authenticated
  using (bucket_id = 'images' and (select private.is_staff()));

-- 5) Limite de pedidos por aparelho/conexão
alter table public.orders add column if not exists client_ip_hash text;
create index if not exists orders_ip_recent_idx on public.orders (client_ip_hash, created_at);

-- create_order: mesma função de antes, com o trecho abaixo no bloco "Proteção contra abuso",
-- o limite geral subindo de 15 para 40 por minuto e client_ip_hash gravado no pedido.
--
--   v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
--   v_ip := coalesce(cf-connecting-ip, x-real-ip, 1º item do x-forwarded-for);
--   v_ip_hash := md5('vaca-trem:' || v_ip);
--   3 pedidos por v_ip_hash a cada 10 min; 15 por dia  -> LIMITE_TELEFONE
--   3 pedidos por telefone a cada 10 min                -> LIMITE_TELEFONE
--   40 pedidos por minuto no total                      -> LIMITE_GERAL
--
-- Versão completa: select pg_get_functiondef('public.create_order(jsonb)'::regprocedure);
