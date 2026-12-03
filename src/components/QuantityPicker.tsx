import { LuMinus, LuPlus } from 'react-icons/lu';
import { isWeight, qtyLabel } from '../lib/format';
import type { Unit } from '../types';
import { cx } from './ui';

const WEIGHT_PRESETS = [0.3, 0.5, 1, 1.5, 2];

export function stepFor(unit: Unit) {
  return isWeight(unit) ? 0.1 : 1;
}

export function minFor(unit: Unit) {
  return isWeight(unit) ? 0.1 : 1;
}

/** Contador com - e +. Para produtos por peso, passos de 100 g. */
export function Stepper({ value, unit, onChange, size = 'md' }: { value: number; unit: Unit; onChange: (v: number) => void; size?: 'sm' | 'md' }) {
  const step = stepFor(unit);
  const min = minFor(unit);
  const dec = () => onChange(Math.max(min, Math.round((value - step) * 10) / 10));
  const inc = () => onChange(Math.round((value + step) * 10) / 10);
  const btn = cx('flex items-center justify-center rounded-full text-ink transition hover:bg-ink/5 active:scale-95 disabled:opacity-30', size === 'sm' ? 'size-8' : 'size-11');
  return (
    <div className={cx('inline-flex w-fit items-center rounded-full bg-paper ring-1 ring-inset ring-ink/15', size === 'sm' ? 'h-9 px-0.5' : 'h-12 px-0.5')}>
      <button type="button" className={btn} onClick={dec} disabled={value <= min} aria-label="Diminuir">
        <LuMinus className="size-4" />
      </button>
      <span className={cx('tabular text-center font-bold', size === 'sm' ? 'min-w-14 text-sm' : 'min-w-20 text-[15px]')} aria-live="polite">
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
    <div className="flex flex-wrap gap-2" role="group" aria-label="Quantidades rápidas">
      {WEIGHT_PRESETS.map((w) => (
        <button
          key={w}
          type="button"
          onClick={() => onChange(w)}
          className={cx(
            'h-9 rounded-full px-3.5 text-sm font-semibold transition',
            Math.abs(value - w) < 0.001 ? 'bg-ink text-cream' : 'bg-paper text-ink ring-1 ring-inset ring-ink/15 hover:ring-ink/30',
          )}
        >
          {qtyLabel(w, 'kg')}
        </button>
      ))}
    </div>
  );
}
