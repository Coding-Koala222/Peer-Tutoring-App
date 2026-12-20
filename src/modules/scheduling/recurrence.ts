import { addDays, localInstant, programDate } from '../availability/calendar';

export function shiftWeeks(start: string, weeks: number, zone: string): string {
  const instant = new Date(start);
  if (!Number.isFinite(instant.getTime()) || !Number.isInteger(weeks)) throw new Error('Invalid recurrence start.');
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(instant);
  const date = addDays(programDate(instant, zone), weeks * 7);
  const shifted = localInstant(date, clock, zone);
  if (!Number.isFinite(shifted)) throw new Error('A recurrence falls in a skipped local time.');
  return new Date(shifted).toISOString();
}

export function recurrenceStarts(start: string, intervalWeeks: number, count: number, zone: string): string[] {
  if (!Number.isInteger(intervalWeeks) || intervalWeeks < 1 || intervalWeeks > 4 ||
      !Number.isInteger(count) || count < 2 || count > 52) throw new Error('Choose 2–52 sessions, every 1–4 weeks.');
  return Array.from({ length: count }, (_, i) => shiftWeeks(start, i * intervalWeeks, zone));
}
