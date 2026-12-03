import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { LuMinus, LuPlus, LuTrash2 } from 'react-icons/lu';
import { isWeight, qtyLabel } from '../lib/format';
import type { Unit } from '../types';
import { cx } from './ui';

const WEIGHT_PRESETS = [0.3, 0.5, 1, 1.5, 2, 3];
const MAX_WEIGHT = 30;
const MAX_UNITS = 50;

export const minFor = (unit: Unit) => (isWeight(unit) ? 0.1 : 1);
const maxFor = (unit: Unit) => (isWeight(unit) ? MAX_WEIGHT : MAX_UNITS);

/** Passo do peso cresce junto com a quantidade: 100 g até 1 kg, 250 g até 5 kg, 500 g acima disso. */
export function stepFor(unit: Unit, value = 0) {
  if (!isWeight(unit)) return 1;
  if (value < 1 - 1e-9) return 0.1;
  if (value < 5 - 1e-9) return 0.25;
  return 0.5;
}

const roundQty = (v: number, unit: Unit) => (isWeight(unit) ? Math.round(v * 20) / 20 : Math.round(v));
const clamp = (v: number, unit: Unit) => Math.min(maxFor(unit), Math.max(minFor(unit), roundQty(v, unit)));

/** Entende "1,5", "1.5 kg", "800 g" e "800" (acima de 30 vira gramas). */
export function parseQty(text: string, unit: Unit): number | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, '');
  if (!t) return null;
  const m = t.match(/^(\d+(?:[.,]\d+)?)(kg|k|g|gr|gramas?|quilos?|un|unid|unidades?)?$/);
  if (!m) return null;
  let n = Number(m[1].replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  if (isWeight(unit)) {
    const suffix = m[2] ?? '';
    if (suffix.startsWith('g') || (!suffix && n > MAX_WEIGHT)) n = n / 1000;
  }
  return clamp(n, unit);
}

/**
 * Contador − / +.
 * - Toque no número para digitar a quantidade (ex.: 1,5 ou 800 g).
 * - Segure o − ou o + para mudar rápido.
 * - Com onRemove, o "−" vira lixeira no mínimo.
 */
export function Stepper({ value, unit, onChange, onRemove, size = 'md', className }: { value: number; unit: Unit; onChange: (v: number) => void; onRemove?: () => void; size?: 'sm' | 'md'; className?: string }) {
  const min = minFor(unit);
  const max = maxFor(unit);
  const weight = isWeight(unit);
  const atMin = value <= min + 1e-9;
  const atMax = value >= max - 1e-9;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // valor atual numa ref, para o "segurar" continuar somando a partir do último valor
  const current = useRef(value);
  current.current = value;
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => stop, []);

  const bump = (dir: 1 | -1) => {
    const v = current.current;
    const step = dir > 0 ? stepFor(unit, v) : stepFor(unit, v - 1e-6);
    const next = clamp(Math.round((v + dir * step) * 100) / 100, unit);
    if (next !== v) {
      current.current = next;
      onChange(next);
    }
  };

  const start = (dir: 1 | -1) => (e: PointerEvent) => {
    held.current = false;
    if (e.button !== 0) return;
    if (dir < 0 && atMin) return; // no mínimo, o clique normal remove (ou não faz nada)
    held.current = true;
    bump(dir);
    let delay = 380;
    const loop = () => {
      bump(dir);
      delay = Math.max(60, delay * 0.82);
      timer.current = window.setTimeout(loop, delay);
    };
    timer.current = window.setTimeout(loop, delay);
  };

  const click = (dir: 1 | -1) => () => {
    // clique já tratado pelo pointerdown (mouse/toque); aqui só teclado ou o "remover"
    if (held.current) {
      held.current = false;
      return;
    }
    if (dir < 0 && atMin) {
      onRemove?.();
      return;
    }
    bump(dir);
  };

  const openEditor = () => {
    cancelled.current = false;
    setDraft(weight ? String(value).replace('.', ',') : String(value));
    setEditing(true);
  };
  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const cancelled = useRef(false);
  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const q = parseQty(draft, unit);
    if (q !== null && q !== value) onChange(q);
    setEditing(false);
  };

  const btn = cx('flex shrink-0 touch-none select-none items-center justify-center rounded-[5px] text-ink transition-colors hover:bg-ink/5 disabled:opacity-30', size === 'sm' ? 'size-8' : 'size-10');
  const textSize = size === 'sm' ? 'text-sm' : 'text-[15px]';

  return (
    <div className={cx('inline-flex items-center justify-between rounded-md border border-ink/20 bg-paper p-0.5', size === 'sm' ? 'h-9' : 'h-12', className)}>
      <button
        type="button"
        className={btn}
        onPointerDown={start(-1)}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onClick={click(-1)}
        disabled={atMin && !onRemove}
        aria-label={atMin && onRemove ? 'Remover' : 'Diminuir'}
      >
        {atMin && onRemove ? <LuTrash2 className="size-4" /> : <LuMinus className="size-4" />}
      </button>

      {editing ? (
        <span className="flex min-w-0 flex-1 items-center justify-center gap-1 px-1">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                cancelled.current = true;
                setEditing(false);
              }
            }}
            inputMode="decimal"
            enterKeyHint="done"
            aria-label={weight ? 'Peso em kg' : 'Quantidade'}
            className={cx('tabular w-full min-w-0 rounded-[4px] bg-cream px-1 text-center font-semibold text-ink outline-none', textSize, size === 'sm' ? 'h-7' : 'h-9')}
          />
          {weight && <span className={cx('shrink-0 text-ash', textSize)}>kg</span>}
        </span>
      ) : (
        <button
          type="button"
          onClick={openEditor}
          title="Toque para digitar"
          aria-label={`${qtyLabel(value, unit)}. Toque para digitar a quantidade`}
          className={cx('tabular min-w-0 flex-1 cursor-text whitespace-nowrap px-1 text-center font-semibold underline decoration-ink/25 decoration-dotted underline-offset-4', textSize)}
          aria-live="polite"
        >
          {qtyLabel(value, unit)}
        </button>
      )}

      <button
        type="button"
        className={btn}
        onPointerDown={start(1)}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onClick={click(1)}
        disabled={atMax}
        aria-label="Aumentar"
      >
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
