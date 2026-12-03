import { useEffect, useState } from 'react';
import { LuStar } from 'react-icons/lu';
import { safeUrl } from '../lib/format';
import { openStatus } from '../lib/hours';
import { useStore } from '../state/store';
import { cx } from './ui';

/** "Aberto agora, fecha às 19h" calculado pelos horários cadastrados (horário de Brasília). */
export function OpenBadge({ className, onLight }: { className?: string; onLight?: boolean }) {
  const { settings } = useStore();
  const [, tick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => tick((x) => x + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  const st = settings ? openStatus(settings.hours) : null;
  if (!st) return null;
  return (
    <span className={cx('inline-flex items-center gap-2 font-semibold', className)}>
      <span className={cx('size-2.5 shrink-0 rounded-full', st.open ? 'bg-[#4ade80] shadow-[0_0_0_3px_rgba(74,222,128,0.25)]' : onLight ? 'bg-ash' : 'bg-white/40')} />
      {st.text}
    </span>
  );
}

/** Nota no Google (só os números). */
export function RatingBadge({ className, onLight }: { className?: string; onLight?: boolean }) {
  const { settings } = useStore();
  const rating = settings?.google_rating != null ? Number(settings.google_rating) : null;
  if (rating == null || !settings) return null;
  const reviews = settings.google_reviews ?? 0;
  const label = (
    <>
      <span className="flex items-center gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <LuStar key={i} className={cx('size-4', i <= Math.round(rating) ? 'fill-tag text-tag' : onLight ? 'text-ink/25' : 'text-white/30')} />
        ))}
      </span>
      <span className="tabular font-bold">{rating.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}</span>
      <span className={onLight ? 'text-ash' : 'text-white/65'}>no Google{reviews ? `, ${reviews} avaliações` : ''}</span>
    </>
  );
  const cls = cx('inline-flex items-center gap-2', className);
  const gUrl = safeUrl(settings.google_url);
  return gUrl ? (
    <a href={gUrl} target="_blank" rel="noopener noreferrer" className={cx(cls, 'hover:underline')} aria-label={`Nota ${rating} no Google${reviews ? `, ${reviews} avaliações` : ''}`}>{label}</a>
  ) : (
    <span className={cls}>{label}</span>
  );
}
