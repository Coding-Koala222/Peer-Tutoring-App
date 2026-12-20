import { describe, expect, it } from 'vitest';
import { googleCalendarDraft } from './googleDraft';
import { partnerships } from '../../data/fixtures';

describe('Google Calendar draft', () => {
  it('includes the session times, location and optional Meet link', () => {
    const url = new URL(googleCalendarDraft({
      id: 's', partnershipId: 'p1', startsAt: '2026-12-21T23:00:00Z', durationMinutes: 45,
      location: 'Library', meetingUrl: 'https://meet.google.com/abc-defg-hij',
    }, partnerships[0], 'America/Los_Angeles'));
    expect(url.searchParams.get('dates')).toBe('20261221T230000Z/20261221T234500Z');
    expect(url.searchParams.get('location')).toBe('Library');
    expect(url.searchParams.get('details')).toContain('https://meet.google.com/abc-defg-hij');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
  });
});
