import { programDate, subtractIntervals, windowsOnDate } from '../availability/calendar';
import type { Partnership } from '../matching/types';
import type { Person } from '../participants/types';
import type { TutoringSession } from './types';

export interface BookingContext {
  people: Person[];
  partnerships: Partnership[];
  sessions: TutoringSession[];
  timeZone: string;
}

export function bookingError(
  partnershipId: string, startsAt: string, duration: number, context: BookingContext, excludeId?: string,
): string | null {
  const partnership = context.partnerships.find((p) => p.id === partnershipId && p.status === 'active');
  if (!partnership) return 'Choose an active partnership.';
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start) || !Number.isInteger(duration) || duration < 5 || duration > 240)
    return 'Choose a valid start time and a duration between 5 and 240 minutes.';
  const end = start + duration * 60000;
  const date = programDate(new Date(start), context.timeZone);
  const ids = [partnership.tutorId, partnership.tuteeId];
  for (const id of ids) {
    const person = context.people.find((p) => p.id === id && p.active);
    if (!person) return 'Both participants must be active.';
    if (!windowsOnDate(person, date, context.timeZone).some((w) => start >= w.start && end <= w.end))
      return `${person.name} is unavailable for this time.`;
  }
  const related = new Set(context.partnerships.filter((p) =>
    ids.includes(p.tutorId) || ids.includes(p.tuteeId)).map((p) => p.id));
  if (context.sessions.some((s) => s.id !== excludeId && s.status !== 'cancelled' && related.has(s.partnershipId) &&
      start < Date.parse(s.startsAt) + s.durationMinutes * 60000 && end > Date.parse(s.startsAt)))
    return 'One of the participants already has a session at that time.';
  return null;
}

export function availableStarts(
  partnershipId: string, date: string, duration: number, context: BookingContext, excludeId?: string,
): string[] {
  const partnership = context.partnerships.find((p) => p.id === partnershipId && p.status === 'active');
  if (!partnership || !Number.isInteger(duration) || duration < 5 || duration > 240 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const tutor = context.people.find((p) => p.id === partnership.tutorId);
  const tutee = context.people.find((p) => p.id === partnership.tuteeId);
  if (!tutor?.active || !tutee?.active) return [];
  const ids = new Set(context.partnerships.filter((p) =>
    [p.tutorId, p.tuteeId].some((id) => id === tutor.id || id === tutee.id)).map((p) => p.id));
  const busy = context.sessions.filter((s) => s.id !== excludeId && s.status !== 'cancelled' && ids.has(s.partnershipId))
    .map((s) => ({ start: Date.parse(s.startsAt), end: Date.parse(s.startsAt) + s.durationMinutes * 60000 }));
  const starts = new Set<number>();
  for (const a of windowsOnDate(tutor, date, context.timeZone)) {
    for (const b of windowsOnDate(tutee, date, context.timeZone)) {
      const overlap = { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
      if (overlap.end <= overlap.start) continue;
      for (const free of subtractIntervals(overlap, busy)) {
        for (let t = free.start; t + duration * 60000 <= free.end; t += 15 * 60000) starts.add(t);
      }
    }
  }
  return [...starts].sort((a, b) => a - b).map((t) => new Date(t).toISOString());
}
