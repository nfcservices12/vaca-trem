import { useEffect, useState } from 'react';
import { LuCookie, LuTrash2 } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { Button } from '../components/ui';
import { phoneMask } from '../lib/format';
import { Link } from '../lib/router';
import { waLink } from '../lib/whatsapp';
import { useStore } from '../state/store';

export const COOKIE_NOTICE_KEY = 'vt-aviso-cookies';
const UPDATED = '05/12/2026';

/** Itens que o site guarda no aparelho do cliente (nada é usado para rastrear ou anunciar). */
const ITEMS: { name: string; what: string; how: string }[] = [
  { name: 'vt-cart-v1', what: 'Os produtos e as quantidades do seu carrinho, para não sumirem se você fechar a página.', how: 'Até você finalizar o pedido ou esvaziar o carrinho' },
  { name: 'vt-customer', what: 'Nome, telefone e endereço do último pedido, para preencher o formulário da próxima vez.', how: 'Até você apagar (botão abaixo)' },
  { name: 'vt-last-order', what: 'O resumo do pedido que acabou de ser feito, para mostrar a tela de confirmação.', how: 'Até fechar a aba do navegador' },
  { name: COOKIE_NOTICE_KEY, what: 'Lembra que você já viu o aviso de cookies, para ele não aparecer de novo.', how: 'Até você limpar os dados do navegador' },
  { name: 'vt-admin-session', what: 'Só para a equipe do açougue: mantém o login no painel administrativo.', how: 'Até sair do painel' },
];

export function CookiesPage() {
  const { settings } = useStore();
  const toast = useToast();
  const [hasSaved, setHasSaved] = useState(false);
  useEffect(() => {
    try {
      setHasSaved(!!localStorage.getItem('vt-customer') || !!localStorage.getItem('vt-cart-v1'));
    } catch {
      /* armazenamento indisponível */
    }
  }, []);

  const forget = () => {
    try {
      localStorage.removeItem('vt-customer');
      localStorage.removeItem('vt-cart-v1');
      sessionStorage.removeItem('vt-last-order');
    } catch {
      /* armazenamento indisponível */
    }
    setHasSaved(false);
    toast('Seus dados foram apagados deste aparelho.', 'ok');
    // recarrega para o carrinho refletir a limpeza
    setTimeout(() => window.location.reload(), 900);
  };

  const name = settings?.name || 'Vaca Trem';
  const wa = settings?.whatsapp;

  return (
    <div className="container-page max-w-3xl pt-8 md:pt-14">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-paper text-wine"><LuCookie className="size-7" /></span>
        <div>
          <h1 className="font-display text-[40px] font-bold leading-none">Política de cookies</h1>
          <p className="mt-2 text-[15px] text-white/65">Atualizada em {UPDATED}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-6 rounded-xl bg-paper p-5 text-[16px] leading-relaxed text-smoke md:p-8">
        <section>
          <h2 className="font-display text-2xl font-bold text-ink">O que são cookies</h2>
          <p className="mt-2">Cookies e o “armazenamento local” do navegador são pequenos arquivos que um site guarda no seu celular ou computador. Eles servem para o site lembrar de algumas informações enquanto você navega.</p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold text-ink">Como o site do {name} usa</h2>
          <p className="mt-2">Usamos <strong className="text-ink">apenas itens essenciais</strong>, necessários para o catálogo e o carrinho funcionarem. <strong className="text-ink">Não usamos</strong> cookies de propaganda, de rastreamento, de redes sociais nem ferramentas de estatística (como Google Analytics ou Pixel do Facebook). Nada disso é vendido ou compartilhado para anúncios.</p>
          <p className="mt-2">As informações abaixo ficam guardadas <strong className="text-ink">somente no seu aparelho</strong>:</p>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line text-[15px]">
            {ITEMS.map((it) => (
              <li key={it.name} className="flex flex-col gap-1 p-3.5 sm:grid sm:grid-cols-[150px_1fr] sm:gap-4">
                <span className="font-mono text-[13px] font-semibold text-ink">{it.name}</span>
                <span>
                  {it.what}
                  <span className="mt-0.5 block text-[13px] text-ash">Duração: {it.how.charAt(0).toLowerCase() + it.how.slice(1)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold text-ink">Serviços de terceiros</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li><strong className="text-ink">Google Fonts</strong>: carrega as letras do site. O Google recebe o endereço IP do seu aparelho para entregar os arquivos, mas não grava cookies.</li>
            <li><strong className="text-ink">Supabase</strong>: guarda o catálogo e os pedidos enviados. Não grava cookies para quem só visita o site.</li>
            <li><strong className="text-ink">WhatsApp e Google Maps</strong>: só são abertos se você tocar nos botões de contato ou endereço. A partir daí valem as políticas desses serviços.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold text-ink">Por que não pedimos sua autorização</h2>
          <p className="mt-2">Como usamos só itens essenciais para o site funcionar, eles não dependem do seu consentimento, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018) e o guia de cookies da Autoridade Nacional de Proteção de Dados (ANPD). Mostramos um aviso na primeira visita para você saber como funciona.</p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold text-ink">Como apagar</h2>
          <p className="mt-2">Você pode apagar a qualquer momento os dados guardados neste aparelho pelo botão abaixo, ou limpando os dados de navegação nas configurações do seu navegador. Bloquear todo o armazenamento pode impedir o carrinho de funcionar.</p>
          <Button variant="danger" className="mt-4" onClick={forget} disabled={!hasSaved} icon={<LuTrash2 className="size-4" />}>
            {hasSaved ? 'Apagar meus dados deste aparelho' : 'Nenhum dado guardado neste aparelho'}
          </Button>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold text-ink">Dúvidas</h2>
          <p className="mt-2">
            Fale com o {name}
            {wa ? (
              <> pelo WhatsApp <a href={waLink(wa, 'Olá! Tenho uma dúvida sobre os dados no site.')} target="_blank" rel="noopener noreferrer" className="font-semibold text-blood underline underline-offset-4">{phoneMask(wa.replace(/^55(?=\d{10,11}$)/, ''))}</a></>
            ) : null}
            {settings?.address ? <> ou na loja, em {settings.address}</> : null}.
          </p>
        </section>
      </div>

      <Link to="/" className="mt-6 inline-block font-semibold text-white underline underline-offset-4">Voltar ao início</Link>
    </div>
  );
}

/** Aviso discreto na primeira visita. Some depois de "Entendi". */
export function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!localStorage.getItem(COOKIE_NOTICE_KEY));
    } catch {
      setShow(false);
    }
  }, []);
  if (!show) return null;
  const close = () => {
    try {
      localStorage.setItem(COOKIE_NOTICE_KEY, '1');
    } catch {
      /* armazenamento indisponível */
    }
    setShow(false);
  };
  return (
    <div role="region" aria-label="Aviso de cookies" className="safe-bottom fixed inset-x-0 bottom-0 z-50 p-3 animate-rise md:bottom-4 md:left-4 md:right-auto md:max-w-md md:p-0">
      <div className="flex flex-col gap-3 rounded-xl bg-paper p-4 text-[14px] leading-snug text-smoke shadow-lift ring-1 ring-black/5 sm:flex-row sm:items-center">
        <LuCookie className="hidden size-6 shrink-0 text-wine sm:block" aria-hidden />
        <p className="flex-1">
          Usamos só cookies essenciais para o carrinho funcionar. Nada de rastreamento ou propaganda.{' '}
          <Link to="/cookies" onClick={close} className="font-semibold text-blood underline underline-offset-2">Saiba mais</Link>
        </p>
        <Button size="sm" onClick={close} className="shrink-0">Entendi</Button>
      </div>
    </div>
  );
}
