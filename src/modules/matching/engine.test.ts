import { describe, expect, it } from 'vitest';
import type { Person } from '../participants/types';
import { addDays, localInstant, subtractIntervals, windowsOnDate } from '../availability/calendar';
import { validateWindows } from '../availability/types';
import { approveMatch, openRequests, suggestTutors, type MatchContext } from './engine';

const zone = 'America/Los_Angeles';
function person(id: string, role: 'tutor' | 'tutee'): Person {
  return {
    id, name: id, roles: [role], offers: role === 'tutor' ? ['Mathematics'] : [],
    needs: role === 'tutee' ? ['Mathematics'] : [], active: true, color: 'mint',
    availability: [{ weekday: 1, start: '15:00', end: '17:00' }], exceptions: [],
  };
}
function context(): MatchContext {
  return {
    people: [person('tutee', 'tutee'), person('b', 'tutor'), person('a', 'tutor')],
    partnerships: [], sessions: [], startDate: '2026-12-21', days: 7, timeZone: zone, durationMinutes: 45,
  };
}
const request = { tuteeId: 'tutee', subject: 'Mathematics' as const };

describe('availability', () => {
  it('converts program-local times and handles daylight-saving offsets', () => {
    expect(new Date(localInstant('2026-12-21', '15:00', zone)).toISOString()).toBe('2026-12-21T23:00:00.000Z');
    expect(new Date(localInstant('2026-07-20', '15:00', zone)).toISOString()).toBe('2026-07-20T22:00:00.000Z');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('uses date exceptions in place of weekly windows', () => {
    const p = person('a', 'tutor');
    p.exceptions = [{ date: '2026-12-21', windows: [] }];
    expect(windowsOnDate(p, '2026-12-21', zone)).toEqual([]);
    p.exceptions[0].windows = [{ start: '13:00', end: '14:00' }];
    expect(windowsOnDate(p, '2026-12-21', zone)[0].end - windowsOnDate(p, '2026-12-21', zone)[0].start).toBe(3600000);
  });
  it('rejects invalid and reversed times', () => {
    expect(validateWindows([{ start: '16:00', end: '15:00' }])).toBeTruthy();
    expect(validateWindows([{ start: '15:00', end: '15:00' }])).toBeTruthy();
    expect(validateWindows([{ start: '', end: '15:00' }])).toBeTruthy();
    expect(validateWindows([{ start: '15:00', end: '16:00' }])).toBeNull();
  });
  it('subtracts busy intervals and allows adjacent windows', () => {
    expect(subtractIntervals({ start: 0, end: 100 }, [{ start: 30, end: 60 }, { start: 100, end: 120 }]))
      .toEqual([{ start: 0, end: 30 }, { start: 60, end: 100 }]);
  });
});

describe('matching', () => {
  it('ranks eligible tutors deterministically and explains usable windows', () => {
    const candidates = suggestTutors(request, context());
    expect(candidates.map((c) => c.tutor.id)).toEqual(['a', 'b']);
    expect(candidates[0].windows).toHaveLength(1);
  });
  it('excludes wrong subjects, inactive tutors and insufficient overlap', () => {
    const c = context();
    c.people[1].active = false;
    c.people[2].offers = ['Biology'];
    expect(suggestTutors(request, c)).toEqual([]);
    c.people[2].offers = ['Mathematics'];
    c.people[2].availability[0].start = '16:30';
    expect(suggestTutors(request, c)).toEqual([]);
  });
  it('subtracts sessions across both roles of the same person', () => {
    const c = context();
    c.partnerships = [{ id: 'existing', tutorId: 'b', tuteeId: 'a', subject: 'Mathematics', status: 'active' }];
    c.sessions = [{ id: 's', partnershipId: 'existing', startsAt: new Date(localInstant('2026-12-21', '15:00', zone)).toISOString(), durationMinutes: 90, location: 'Library' }];
    expect(suggestTutors(request, c)).toEqual([]);
  });
  it('removes stale suggestions after availability changes', () => {
    const c = context();
    c.people[1].exceptions = [{ date: c.startDate, windows: [] }];
    expect(suggestTutors(request, c).map((candidate) => candidate.tutor.id)).toEqual(['a']);
    expect(approveMatch(request, 'b', c, 'new')).toBeNull();
  });
  it('allows a tutor to have multiple partnerships and prevents duplicate subject matches', () => {
    const c = context();
    c.people.push(person('second', 'tutee'));
    const partnership = approveMatch(request, 'a', c, 'p1')!;
    c.partnerships.push(partnership);
    expect(approveMatch(request, 'b', c, 'duplicate')).toBeNull();
    expect(openRequests(c.people, c.partnerships)).toEqual([{ tuteeId: 'second', subject: 'Mathematics' }]);
    expect(approveMatch({ tuteeId: 'second', subject: 'Mathematics' }, 'a', c, 'p2')?.tutorId).toBe('a');
  });
  it('never suggests the requester as their own tutor', () => {
    const c = context();
    c.people[0].roles.push('tutor');
    c.people[0].offers = ['Mathematics'];
    expect(suggestTutors(request, c).map((candidate) => candidate.tutor.id)).not.toContain('tutee');
  });
});
