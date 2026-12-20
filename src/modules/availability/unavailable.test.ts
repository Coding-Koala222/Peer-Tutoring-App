import { describe, expect, it } from 'vitest';
import { findPerson } from '../../data/fixtures';
import { unavailableForSession } from './unavailable';

describe('session unavailability', () => {
  it('removes only the session window on that date', () => {
    const person = structuredClone(findPerson('maya'));
    const exceptions = unavailableForSession(person, '2026-12-21T23:00:00Z', 45, 'America/Los_Angeles');
    expect(exceptions).toEqual([{ date: '2026-12-21', windows: [{ start: '15:45', end: '17:00' }] }]);
    expect(person.exceptions).toEqual([]);
  });
  it('preserves existing exceptions and windows outside the session', () => {
    const person = structuredClone(findPerson('maya'));
    person.exceptions = [
      { date: '2026-12-21', windows: [{ start: '14:00', end: '17:00' }] },
      { date: '2026-12-22', windows: [] },
    ];
    const result = unavailableForSession(person, '2026-12-21T23:00:00Z', 45, 'America/Los_Angeles');
    expect(result).toContainEqual({ date: '2026-12-22', windows: [] });
    expect(result).toContainEqual({ date: '2026-12-21', windows: [
      { start: '14:00', end: '15:00' }, { start: '15:45', end: '17:00' },
    ] });
  });
});
