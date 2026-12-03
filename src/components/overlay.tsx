import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { LuCircleAlert, LuCircleCheck, LuX } from 'react-icons/lu';
import { Button, cx } from './ui';

function useLockScroll(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.dataset.overlay = '1';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      delete document.body.dataset.overlay;
    };
  }, [open, onClose]);
}

// ---------- Modal (folha inferior no celular, janela no computador) ----------
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useLockScroll(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade bg-black/45" onClick={onClose} />
      <div className={cx('relative flex max-h-[92dvh] w-full animate-sheet flex-col rounded-t-2xl bg-paper text-ink shadow-[var(--shadow-lift)] sm:animate-rise sm:rounded-xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="-mr-2 rounded-md p-2 text-ash hover:bg-ink/5" aria-label="Fechar">
            <LuX className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="safe-bottom flex gap-2 border-t border-line px-5 pt-3">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Gaveta lateral (carrinho) ----------
export function Drawer({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useLockScroll(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Carrinho">
      <div className="absolute inset-0 animate-fade bg-black/45" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[440px] animate-drawer flex-col bg-paper text-ink shadow-[var(--shadow-lift)]">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <div className="font-display text-2xl font-semibold">{title}</div>
          <button onClick={onClose} className="-mr-2 rounded-md p-2 text-ash hover:bg-ink/5" aria-label="Fechar carrinho">
            <LuX className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="safe-bottom shrink-0 border-t border-line px-5 pt-4">{footer}</div>}
      </aside>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirmar', danger, loading, onConfirm, onClose }: { open: boolean; title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>Voltar</Button>
          <Button variant={danger ? 'primary' : 'dark'} className="flex-1" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="pb-2 text-[15px] text-smoke">{message}</div>
    </Modal>
  );
}

// ---------- Avisos rápidos ----------
interface ToastAction {
  label: string;
  onClick: () => void;
}
interface Toast {
  id: number;
  text: string;
  tone: 'ok' | 'error';
  action?: ToastAction;
}
type Push = (text: string, tone?: 'ok' | 'error', action?: ToastAction) => void;
const ToastCtx = createContext<Push>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback<Push>((text, tone = 'ok', action) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone, action }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 5000 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="vt-toasts pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-auto md:left-auto md:right-6 md:top-24 md:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx('pointer-events-auto flex w-full max-w-sm animate-rise items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold shadow-[var(--shadow-lift)]', t.tone === 'ok' ? 'bg-ink text-white' : 'bg-blood text-white')}>
            {t.tone === 'ok' ? <LuCircleCheck className="size-4 shrink-0 text-[#7ed39a]" /> : <LuCircleAlert className="size-4 shrink-0" />}
            <span className="flex-1">{t.text}</span>
            {t.action && (
              <button
                onClick={() => {
                  t.action!.onClick();
                  setToasts((x) => x.filter((y) => y.id !== t.id));
                }}
                className="shrink-0 rounded px-2 py-1 text-[13px] font-bold text-tag hover:bg-white/10"
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
