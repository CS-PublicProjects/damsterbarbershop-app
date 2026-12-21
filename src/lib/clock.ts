let override: (() => Date) | null = null;

/** De huidige tijd. Tests en de demomodus kunnen de klok vastzetten met `setNow`. */
export function now(): Date {
  return override ? override() : new Date();
}

export function setNow(fn: (() => Date) | null): void {
  override = fn;
}

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Amsterdam',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function parts(at: Date): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of formatter.formatToParts(at)) out[p.type] = p.value;
  return out;
}

/** 'yyyy-MM-dd' in Europe/Amsterdam, ongeacht de tijdzone van het toestel. */
export function amsterdamToday(at: Date = now()): string {
  const p = parts(at);
  return `${p.year}-${p.month}-${p.day}`;
}

/** 'yyyy-MM-ddTHH:mm:ss' in Europe/Amsterdam, zonder zone. */
export function amsterdamNow(at: Date = now()): string {
  const p = parts(at);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}
