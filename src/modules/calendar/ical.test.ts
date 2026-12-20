import { describe, expect, it } from 'vitest';
import { calendarFile } from './ical';
import { people, partnerships } from '../../data/fixtures';
import type { TutoringSession } from '../scheduling/types';
import { recurrenceStarts, shiftWeeks } from '../scheduling/recurrence';

describe('calendar export', () => {
  it('exports UTC events with escaped text, stable IDs and optional alarms', () => {
    const session: TutoringSession = {
      id: 'test', partnershipId: 'p1', startsAt: '2026-12-21T23:00:00.000Z',
      durationMinutes: 45, location: 'Library, room 2; upstairs\nDesk \\ A',
    };
    const text = calendarFile([session, { ...session, id: 'cancelled', status: 'cancelled' }], partnerships, people, 15, new Date('2026-12-01T00:00:00Z'));
    expect(text).toContain('UID:test@peer-tutoring.maybeck\r\n');
    expect(text).toContain('DTSTART:20261221T230000Z');
    expect(text).toContain('DTEND:20261221T234500Z');
    expect(text).toContain('LOCATION:Library\\, room 2\\; upstairs\\nDesk \\\\ A');
    expect(text).toContain('TRIGGER:-PT15M');
    expect(text).not.toContain('UID:cancelled');
    expect(calendarFile([session], partnerships, people)).not.toContain('BEGIN:VALARM');
  });
  it('folds long Unicode lines within the iCalendar octet limit', () => {
    const session = { id: 'long', partnershipId: 'p1', startsAt: '2026-12-21T23:00:00Z', durationMinutes: 45, location: '学'.repeat(80) };
    const text = calendarFile([session], partnerships, people);
    expect(text.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
    expect(text.replace(/\r\n /g, '')).toContain('LOCATION:' + session.location);
  });
});

describe('weekly recurrence', () => {
  it('keeps the local meeting time across daylight-saving changes', () => {
    expect(shiftWeeks('2026-03-01T23:00:00.000Z', 1, 'America/Los_Angeles')).toBe('2026-03-08T22:00:00.000Z');
    expect(recurrenceStarts('2026-03-01T23:00:00.000Z', 1, 3, 'America/Los_Angeles')).toHaveLength(3);
  });
  it('requires a bounded series', () => {
    expect(() => recurrenceStarts('2026-03-01T23:00:00Z', 1, 53, 'America/Los_Angeles')).toThrow();
    expect(() => recurrenceStarts('2026-03-01T23:00:00Z', 0, 3, 'America/Los_Angeles')).toThrow();
  });
});
