# Vaca Trem · Sistema do açougue

Catálogo online, carrinho, pedidos pelo WhatsApp e painel administrativo.

- **Site:** `https://nfcservices12.github.io/vaca-trem/`
- **Painel:** `https://nfcservices12.github.io/vaca-trem/admin/`

## Como funciona

| Parte | O que faz |
|---|---|
| Site público | Início, catálogo com busca e categorias, página do produto, carrinho, finalização do pedido |
| Pedido | Salvo no banco e enviado ao WhatsApp do açougue com o resumo pronto |
| Painel `/admin` | Início (números), pedidos com status, produtos, categorias, loja (configurações), equipe |
| Banco | Supabase (projeto **Vaca Trem**, São Paulo) |
| Hospedagem | GitHub Pages, pasta `docs/` |

## Primeiro acesso ao painel

1. Abra `/admin/` e toque em **Primeiro acesso? Criar conta**.
2. **A primeira conta criada vira administrador automaticamente.** As próximas ficam “aguardando liberação” até o administrador aprovar em **Equipe**.
3. O Supabase envia um e-mail de confirmação. Se o link não abrir direito, a conta pode ser confirmada pelo painel do Supabase (Authentication → Users).

## Segurança

Revisão completa feita em 03/12/2026, com testes de ataque como visitante, cadastro pendente e funcionário.

- Todas as tabelas têm **RLS** ativado. Visitantes só **leem** produtos, categorias ativas e configurações; não têm nenhuma permissão de escrita.
- Pedidos só entram pela função `create_order`, que:
  - **recalcula todos os preços no banco** (ignora qualquer preço ou total enviado pelo navegador);
  - valida nome, telefone, endereço, forma de pagamento, quantidades (0,1 a 30 kg; 1 a 50 unidades), produto repetido e disponibilidade;
  - limita pedidos **por aparelho/conexão** (3 a cada 10 min e 15 por dia), **por telefone** (3 a cada 10 min) e 40 por minuto no total. O IP não é guardado, só um código embaralhado (`client_ip_hash`).
- Cadastro novo fica **aguardando liberação**; só o administrador libera. Ninguém muda o próprio acesso e a loja nunca fica sem administrador (trigger `guard_profile_role`).
- A equipe só altera o **status** dos pedidos; só o administrador apaga pedidos.
- Links e fotos (Google, Maps, logo, banner, produtos) só aceitam `https://`, no banco e no site. Isso impede que alguém da equipe cole um link `javascript:` para roubar a sessão do administrador.
- Fotos: bucket `images`, só JPG/PNG/WebP até 5 MB, só a equipe envia ou apaga.
- Funções de permissão ficam no schema `private` (fora da API). O site usa apenas a chave pública (anon); a `service_role` nunca vai para o código.
- As migrações do banco ficam em `supabase/migrations/`.

Pendente no painel do Supabase (não dá para mudar pelo código):
- **Authentication → Attack Protection → proteção contra senhas vazadas** (só nos planos pagos).

## Banco de dados

`profiles`, `categories`, `products`, `orders`, `order_items`, `store_settings` + bucket `images` (fotos, máx. 5 MB, só equipe envia; o painel já reduz a foto antes de enviar).

“Ofertas” não é uma tabela: o site reúne automaticamente os produtos com preço promocional.

## Estrutura

```
src/
  config.ts            chaves públicas do Supabase
  types.ts             tipagens
  lib/                 cliente Supabase, rotas, formatação, validação, WhatsApp, fotos
  services/            acesso a dados (catálogo, pedidos, painel)
  state/               loja (atualiza sozinha a cada 1 min) e carrinho (salvo no aparelho)
  components/          componentes compartilhados
  pages/               páginas públicas
  admin/               painel (carregado só quando abrem /admin)
public/                arquivos copiados como estão (favicon, redirecionamento /admin)
build.mjs              build com esbuild + Tailwind CSS v4 → docs/
```

## Build

Precisa de Node 20+ com `react`, `react-dom`, `react-icons`, `esbuild` e `tailwindcss` instalados:

```bash
npm install
npm run build      # gera docs/
```

Depois é só enviar `docs/` para o GitHub. O GitHub Pages publica sozinho (Settings → Pages → branch `main`, pasta `/docs`).

## Ainda falta (dados do cliente)

- WhatsApp, endereço, horários, Instagram, taxa de entrega e pedido mínimo → painel, **Loja**
- Logo e foto do banner → painel, **Loja**
- Produtos reais com fotos → painel, **Produtos** (os de exemplo têm o selo “Exemplo” e podem ser apagados de uma vez)
