import type { Person } from '../participants/types';
import { programDate } from './calendar';
import { minutesFromTime, type AvailabilityException } from './types';

// Remove only the meeting's local time from that date's availability.
export function unavailableForSession(
  person: Person, startsAt: string, durationMinutes: number, zone: string,
): AvailabilityException[] {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const date = programDate(start, zone);
  if (programDate(end, zone) !== date) throw new Error('The session must end on the same program date.');
  const clock = (value: Date) => new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(value);
  const from = minutesFromTime(clock(start)), to = minutesFromTime(clock(end));
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
  const existing = person.exceptions.find((entry) => entry.date === date);
  const windows = existing?.windows ?? person.availability.filter((w) => w.weekday === weekday);
  const time = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
  const remaining = windows.flatMap((window) => {
    const a = minutesFromTime(window.start), b = minutesFromTime(window.end);
    if (to <= a || from >= b) return [{ start: window.start, end: window.end }];
    return [
      ...(a < from ? [{ start: time(a), end: time(from) }] : []),
      ...(to < b ? [{ start: time(to), end: time(b) }] : []),
    ];
  });
  return [...person.exceptions.filter((entry) => entry.date !== date), { date, windows: remaining }];
}
