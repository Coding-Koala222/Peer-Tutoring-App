import { minutesFromTime, type AvailabilityWindow } from './types';
import type { Person } from '../participants/types';

const dayMs = 86_400_000;
const partsFor = (date: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day'), hour: value('hour'), minute: value('minute') };
};

export function programDate(date: Date, timeZone: string): string {
  const p = partsFor(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * dayMs).toISOString().slice(0, 10);
}

// Convert a school-local wall time to an instant using the zone's offset on that date.
export function localInstant(date: string, time: string, timeZone: string): number {
  const minutes = minutesFromTime(time);
  if (!Number.isFinite(minutes)) return NaN;
  const wall = Date.parse(`${date}T00:00:00Z`) + minutes * 60000;
  let instant = wall;
  for (let i = 0; i < 3; i++) {
    const p = partsFor(new Date(instant), timeZone);
    const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    const correction = wall - represented;
    if (!correction) return instant;
    instant += correction;
  }
  return NaN; // A skipped local time during a daylight-saving transition.
}

export interface Interval { start: number; end: number }

export function windowsOnDate(person: Person, date: string, timeZone: string): Interval[] {
  const exception = person.exceptions.find((entry) => entry.date === date);
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const windows: Pick<AvailabilityWindow, 'start' | 'end'>[] =
    exception ? exception.windows : person.availability.filter((window) => window.weekday === weekday);
  return windows.map((window) => ({
    start: localInstant(date, window.start, timeZone),
    end: localInstant(date, window.end, timeZone),
  })).filter((window) => Number.isFinite(window.start) && window.end > window.start);
}

export function subtractIntervals(window: Interval, busy: Interval[]): Interval[] {
  let remaining = [window];
  for (const block of busy) {
    remaining = remaining.flatMap((part) => {
      if (block.end <= part.start || block.start >= part.end) return [part];
      return [
        { start: part.start, end: Math.min(part.end, block.start) },
        { start: Math.max(part.start, block.end), end: part.end },
      ].filter((piece) => piece.end > piece.start);
    });
  }
  return remaining;
}
