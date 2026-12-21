import { format, parse } from 'date-fns';
import { nl } from 'date-fns/locale/nl';

/** Cent naar `€28,50`, zonder spatie en met komma. */
export function formatPrice(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  return `${sign}€${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

/** `2026-12-22T12:30:00` of `12:40:00` naar `12:30`; de velden blijven zoals ze zijn. */
export function formatTime(local: string): string {
  const m = /(?:T|^)(\d{2}):(\d{2})/.exec(local);
  return m ? `${m[1]}:${m[2]}` : local;
}

function parseLocalDate(local: string): Date {
  return parse(local.slice(0, 10), 'yyyy-MM-dd', new Date(2000, 0, 1));
}

/** `dinsdag 22 december` */
export function formatDayDate(local: string): string {
  return format(parseLocalDate(local), 'EEEE d MMMM', { locale: nl });
}

/** `di 22 dec` */
export function formatDateChip(date: string): string {
  return format(parseLocalDate(date), 'EEEEEE d MMM', { locale: nl }).replace(/\./g, '');
}
