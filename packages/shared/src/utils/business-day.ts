/**
 * Business days. A restaurant's "Friday" often runs past midnight, so a day starts at
 * `startHour` in the restaurant's time zone, not at midnight UTC.
 * No date library: Intl gives the wall-clock parts in any zone.
 */

const pad = (n: number) => String(n).padStart(2, '0');

function wallClock(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute'), s: get('second') };
}

/** How far the zone is ahead of UTC at that moment, in ms. */
function zoneOffset(at: Date, timeZone: string): number {
  const w = wallClock(at, timeZone);
  return Date.UTC(w.y, w.m - 1, w.d, w.h, w.min, w.s) - Math.floor(at.getTime() / 1000) * 1000;
}

/** The business day a moment belongs to, as YYYY-MM-DD. */
export function businessDate(at: Date, timeZone: string, startHour: number): string {
  const shifted = new Date(at.getTime() - startHour * 3_600_000);
  const w = wallClock(shifted, timeZone);
  return `${w.y}-${pad(w.m)}-${pad(w.d)}`;
}

/** Start (inclusive) and end (exclusive) of a business day, as real moments. */
export function businessDayRange(date: string, timeZone: string, startHour: number): { from: Date; to: Date } {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const startOf = (dayOffset: number) => {
    const guess = Date.UTC(y, m - 1, d + dayOffset, startHour);
    // Two passes settle the offset even on a daylight-saving change.
    let at = guess - zoneOffset(new Date(guess), timeZone);
    at = guess - zoneOffset(new Date(at), timeZone);
    return new Date(at);
  };
  return { from: startOf(0), to: startOf(1) };
}

/** Each business date from `from` to `to`, both included. */
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  const [y, m, d] = from.split('-').map(Number) as [number, number, number];
  for (let i = 0; i < 400; i++) {
    const day = new Date(Date.UTC(y, m - 1, d + i));
    const s = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
    if (s > to) break;
    out.push(s);
  }
  return out;
}
