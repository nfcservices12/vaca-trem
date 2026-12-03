import { ApiError } from './supabase';
import { money } from './format';

const ORDER_ERRORS: Record<string, string> = {
  PEDIDOS_PAUSADOS: 'O açougue não está recebendo pedidos pelo site agora. Chame no WhatsApp.',
  NOME_INVALIDO: 'Informe seu nome.',
  TELEFONE_INVALIDO: 'Informe um telefone com DDD.',
  ENTREGA_INVALIDA: 'Escolha entrega ou retirada.',
  ENTREGA_INDISPONIVEL: 'No momento não estamos fazendo entregas.',
  RETIRADA_INDISPONIVEL: 'No momento não estamos com retirada no balcão.',
  ENDERECO_INVALIDO: 'Informe o endereço completo para entrega.',
  PAGAMENTO_INVALIDO: 'Escolha uma forma de pagamento.',
  OBSERVACAO_LONGA: 'A observação está muito longa.',
  CARRINHO_VAZIO: 'Seu carrinho está vazio.',
  MUITOS_ITENS: 'Pedido com itens demais. Divida em dois pedidos.',
  LIMITE_TELEFONE: 'Você já enviou vários pedidos agora há pouco. Aguarde alguns minutos.',
  LIMITE_GERAL: 'Muitos pedidos ao mesmo tempo. Tente de novo em 1 minuto.',
  PRODUTO_INVALIDO: 'Um produto do carrinho não existe mais. Revise o carrinho.',
  PRODUTO_DUPLICADO: 'Há um produto repetido no carrinho.',
  QUANTIDADE_INVALIDA: 'Uma das quantidades está inválida.',
};

export function orderErrorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const [code, extra] = e.message.split(':');
    if (code === 'PRODUTO_INDISPONIVEL') return `"${extra}" acabou de ficar indisponível. Remova do carrinho para continuar.`;
    if (code === 'PEDIDO_MINIMO') return `O pedido mínimo é de ${money(Number(extra))}.`;
    if (ORDER_ERRORS[code]) return ORDER_ERRORS[code];
  }
  return errorMessage(e);
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const m = e.message.toLowerCase();
    if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
    if (m.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
    if (m.includes('user already registered')) return 'Este e-mail já tem cadastro. Use "Entrar".';
    if (m.includes('password should be')) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (m.includes('rate limit')) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    if (m.includes('duplicate key') && m.includes('slug')) return 'Já existe uma categoria com esse nome.';
    if (m.includes('promo_price') || m.includes('products_check')) return 'O preço promocional precisa ser menor que o preço normal.';
    if (m.includes('_url_https') || m.includes('_safe')) return 'Os links precisam começar com https://';
    if (m.includes('nao_pode_mudar_proprio_acesso')) return 'Você não pode mudar o seu próprio acesso.';
    if (m.includes('precisa_de_um_admin')) return 'A loja precisa ter pelo menos um administrador.';
    if (e.status === 401 || e.status === 403) return 'Sem permissão. Entre novamente no painel.';
    return e.message;
  }
  if (e instanceof TypeError) return 'Sem conexão. Verifique a internet e tente de novo.';
  if (e instanceof Error) return e.message;
  return 'Algo deu errado. Tente de novo.';
}
