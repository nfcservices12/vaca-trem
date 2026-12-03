import { LuMinus, LuPlus, LuTrash2 } from 'react-icons/lu';
import { isWeight, qtyLabel } from '../lib/format';
import type { Unit } from '../types';
import { cx } from './ui';

const WEIGHT_PRESETS = [0.3, 0.5, 1, 1.5, 2, 3];

export const stepFor = (unit: Unit) => (isWeight(unit) ? 0.1 : 1);
export const minFor = (unit: Unit) => (isWeight(unit) ? 0.1 : 1);

/** Contador − / +. Por peso, passos de 100 g. Com onRemove, o "−" vira lixeira no mínimo. */
export function Stepper({ value, unit, onChange, onRemove, size = 'md', className }: { value: number; unit: Unit; onChange: (v: number) => void; onRemove?: () => void; size?: 'sm' | 'md'; className?: string }) {
  const step = stepFor(unit);
  const min = minFor(unit);
  const atMin = value <= min + 1e-9;
  const dec = () => (atMin && onRemove ? onRemove() : onChange(Math.max(min, Math.round((value - step) * 10) / 10)));
  const inc = () => onChange(Math.round((value + step) * 10) / 10);
  const btn = cx('flex shrink-0 items-center justify-center rounded-[5px] text-ink transition-colors hover:bg-ink/5 disabled:opacity-30', size === 'sm' ? 'size-8' : 'size-10');
  return (
    <div className={cx('inline-flex items-center justify-between rounded-md border border-ink/20 bg-paper p-0.5', size === 'sm' ? 'h-9' : 'h-12', className)}>
      <button type="button" className={btn} onClick={dec} disabled={atMin && !onRemove} aria-label={atMin && onRemove ? 'Remover' : 'Diminuir'}>
        {atMin && onRemove ? <LuTrash2 className="size-4" /> : <LuMinus className="size-4" />}
      </button>
      <span className={cx('tabular min-w-0 flex-1 whitespace-nowrap px-1 text-center font-semibold', size === 'sm' ? 'text-sm' : 'text-[15px]')} aria-live="polite">
        {qtyLabel(value, unit)}
      </span>
      <button type="button" className={btn} onClick={inc} aria-label="Aumentar">
        <LuPlus className="size-4" />
      </button>
    </div>
  );
}

export function WeightPresets({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Pesos rápidos">
      {WEIGHT_PRESETS.map((w) => {
        const on = Math.abs(value - w) < 0.001;
        return (
          <button key={w} type="button" onClick={() => onChange(w)} aria-pressed={on} className={cx('h-10 rounded-md border text-sm font-semibold transition-colors', on ? 'border-ink bg-ink text-white' : 'border-ink/20 bg-paper text-ink hover:border-ink')}>
            {qtyLabel(w, 'kg')}
          </button>
        );
      })}
    </div>
  );
}
