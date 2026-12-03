// Lê os horários escritos no painel ("Segunda a sexta" / "8h às 19h") e diz se está aberto agora.
import type { HoursRow } from '../types';

const DAYS: [RegExp, number][] = [
  [/^dom/, 0],
  [/^seg/, 1],
  [/^ter/, 2],
  [/^qua/, 3],
  [/^qui/, 4],
  [/^sex/, 5],
  [/^sab/, 6],
];
const DAY_NAME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function dayOf(word: string): number | null {
  const w = norm(word.trim());
  for (const [re, d] of DAYS) if (re.test(w)) return d;
  return null;
}

/** "Segunda a sexta" → [1..5]; "Sábado e domingo" → [6,0]; "Todos os dias" → [0..6] */
export function parseDays(label: string): number[] {
  const l = norm(label);
  if (/todos|diariamente|todo dia/.test(l)) return [0, 1, 2, 3, 4, 5, 6];
  const out = new Set<number>();
  for (const part of l.split(/,| e /)) {
    const range = part.split(/\s+(?:a|ate)\s+|\s*[-–]\s*/);
    if (range.length === 2) {
      const a = dayOf(range[0]);
      const b = dayOf(range[1]);
      if (a != null && b != null) {
        for (let d = a; ; d = (d + 1) % 7) {
          out.add(d);
          if (d === b) break;
        }
        continue;
      }
    }
    const d = dayOf(part);
    if (d != null) out.add(d);
  }
  return [...out];
}

/** "8h às 19h", "7h30 às 13h", "08:00-19:00" → [480, 1140] (minutos) */
export function parseTime(text: string): [number, number] | null {
  const m = norm(text).match(/(\d{1,2})\s*(?:h|:)?\s*(\d{2})?\s*(?:as|a|ate|-|–)\s*(\d{1,2})\s*(?:h|:)?\s*(\d{2})?/);
  if (!m) return null;
  const open = Number(m[1]) * 60 + Number(m[2] ?? 0);
  const close = Number(m[3]) * 60 + Number(m[4] ?? 0);
  return close > open ? [open, close] : null;
}

const fmt = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
};

function nowInSaoPaulo() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day: wd < 0 ? new Date().getDay() : wd, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export interface OpenStatus {
  open: boolean;
  text: string;
}

export function openStatus(rows: HoursRow[]): OpenStatus | null {
  const schedule = new Map<number, [number, number]>();
  for (const r of rows) {
    const t = parseTime(r.time);
    if (!t) continue;
    for (const d of parseDays(r.label)) schedule.set(d, t);
  }
  if (schedule.size === 0) return null;
  const { day, minutes } = nowInSaoPaulo();
  const today = schedule.get(day);
  if (today && minutes >= today[0] && minutes < today[1]) {
    return { open: true, text: `Aberto agora, fecha às ${fmt(today[1])}` };
  }
  if (today && minutes < today[0]) return { open: false, text: `Fechado agora, abre hoje às ${fmt(today[0])}` };
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const t = schedule.get(d);
    if (t) return { open: false, text: `Fechado agora, abre ${i === 1 ? 'amanhã' : DAY_NAME[d]} às ${fmt(t[0])}` };
  }
  return null;
}
