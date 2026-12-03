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

- Todas as tabelas têm **RLS** ativado. Visitantes só leem produtos, categorias ativas e configurações.
- Pedidos só entram pela função `create_order`, que:
  - **recalcula todos os preços no banco** (ignora qualquer valor enviado pelo navegador);
  - valida nome, telefone, endereço, forma de pagamento, quantidades e disponibilidade;
  - limita 3 pedidos por telefone a cada 10 minutos e 15 pedidos por minuto no total.
- Só equipe/admin leem pedidos; a equipe só altera o **status**.
- Só o admin libera acessos. Funções de permissão ficam no schema `private` (fora da API).
- O frontend usa apenas a chave pública (anon). A `service_role` nunca vai para o código.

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
