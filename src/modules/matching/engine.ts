import { addDays, subtractIntervals, windowsOnDate, type Interval } from '../availability/calendar';
import type { Person, Subject } from '../participants/types';
import type { TutoringSession } from '../scheduling/types';
import type { Partnership } from './types';

export interface MatchRequest { tuteeId: string; subject: Subject }
export interface MatchContext {
  people: Person[];
  partnerships: Partnership[];
  sessions: TutoringSession[];
  startDate: string;
  days: number;
  timeZone: string;
  durationMinutes: number;
}
export interface Candidate { tutor: Person; windows: Interval[] }

export function openRequests(people: Person[], partnerships: Partnership[]): MatchRequest[] {
  return people.filter((person) => person.active && person.roles.includes('tutee'))
    .flatMap((person) => person.needs
      .filter((subject) => !partnerships.some((p) => p.status === 'active' && p.tuteeId === person.id && p.subject === subject))
      .map((subject) => ({ tuteeId: person.id, subject })));
}

export function suggestTutors(request: MatchRequest, context: MatchContext): Candidate[] {
  const { people, partnerships, sessions, startDate, days, timeZone, durationMinutes } = context;
  if (!openRequests(people, partnerships).some((r) => r.tuteeId === request.tuteeId && r.subject === request.subject)) return [];
  const tutee = people.find((person) => person.id === request.tuteeId)!;
  const duration = durationMinutes * 60000;
  if (duration <= 0) return [];

  function commitments(personId: string): Interval[] {
    const ids = new Set(partnerships.filter((p) => p.tutorId === personId || p.tuteeId === personId).map((p) => p.id));
    return sessions.filter((session) => session.status !== 'cancelled' && ids.has(session.partnershipId)).map((session) => ({
      start: Date.parse(session.startsAt),
      end: Date.parse(session.startsAt) + session.durationMinutes * 60000,
    }));
  }
  return people.filter((tutor) => tutor.active && tutor.id !== tutee.id &&
    tutor.roles.includes('tutor') && tutor.offers.includes(request.subject))
    .map((tutor): Candidate => {
      const busy = [...commitments(tutor.id), ...commitments(tutee.id)];
      const windows: Interval[] = [];
      for (let i = 0; i < days; i++) {
        const date = addDays(startDate, i);
        for (const a of windowsOnDate(tutor, date, timeZone)) {
          for (const b of windowsOnDate(tutee, date, timeZone)) {
            const overlap = { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
            if (overlap.end <= overlap.start) continue;
            windows.push(...subtractIntervals(overlap, busy).filter((w) => w.end - w.start >= duration));
          }
        }
      }
      return { tutor, windows: windows.sort((a, b) => a.start - b.start) };
    })
    .filter((candidate) => candidate.windows.length > 0)
    .sort((a, b) => b.windows.length - a.windows.length || a.tutor.id.localeCompare(b.tutor.id));
}

export function approveMatch(request: MatchRequest, tutorId: string, context: MatchContext, id: string): Partnership | null {
  if (!suggestTutors(request, context).some((candidate) => candidate.tutor.id === tutorId)) return null;
  return { id, tutorId, tuteeId: request.tuteeId, subject: request.subject, status: 'active' };
}
