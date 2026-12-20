import { describe, expect, it } from 'vitest';
import { selectRole } from './types';
import { findPerson, people, partnerships, sessions, unmatchedTutees } from '../../data/fixtures';

describe('role selection', () => {
  it('keeps the requested role when the person holds it', () => {
    expect(selectRole(findPerson('alex'), 'tutee')).toBe('tutee');
  });
  it('falls back to the first role for an unavailable role', () => {
    expect(selectRole(findPerson('alex'), 'project-manager')).toBe('tutor');
  });
});

describe('fictional fixtures', () => {
  it('has unique people with at least one role', () => {
    expect(new Set(people.map((person) => person.id)).size).toBe(people.length);
    expect(people.every((person) => person.roles.length > 0)).toBe(true);
  });
  it('links partnerships to the correct roles and subjects', () => {
    for (const partnership of partnerships) {
      const tutor = findPerson(partnership.tutorId);
      const tutee = findPerson(partnership.tuteeId);
      expect(tutor.roles).toContain('tutor');
      expect(tutor.offers).toContain(partnership.subject);
      expect(tutee.roles).toContain('tutee');
      expect(tutee.needs).toContain(partnership.subject);
    }
  });
  it('includes multiple partnerships and unmatched tutees', () => {
    expect(partnerships.filter((partnership) => partnership.tutorId === 'maya')).toHaveLength(2);
    expect(unmatchedTutees().map((person) => person.id)).toContain('noah');
  });
  it('links every session to a partnership', () => {
    expect(sessions.every((session) => partnerships.some((partnership) => partnership.id === session.partnershipId))).toBe(true);
  });
});
