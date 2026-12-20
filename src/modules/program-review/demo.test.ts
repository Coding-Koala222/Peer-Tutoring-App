import { describe, expect, it } from 'vitest';
import { applyReview, type ReviewRecord } from './demo';

const initial: ReviewRecord = { partnershipId: 'p1' };

describe('fictional program review preview', () => {
  it('keeps attendance separate from a promise to attend', () => {
    expect(applyReview(initial, { kind: 'attendance', value: 'present' }, 'project-manager'))
      .toEqual({ partnershipId: 'p1', attendance: 'present' });
    expect(applyReview(initial, { kind: 'attendance', value: 'present' }, 'tutee')).toBe(initial);
  });
  it('records a trimmed goal and clears an empty one', () => {
    const updated = applyReview(initial, { kind: 'goal', value: '  Practice fractions  ' }, 'tutee');
    expect(updated.goal).toBe('Practice fractions');
    expect(applyReview(updated, { kind: 'goal', value: ' ' }, 'tutee').goal).toBeUndefined();
  });
  it('keeps check-ins and feedback independent', () => {
    const checked = applyReview(initial, { kind: 'checkIn', value: 'more-practice' }, 'tutee');
    expect(applyReview(checked, { kind: 'feedback', value: 'discuss' }, 'tutee'))
      .toEqual({ partnershipId: 'p1', checkIn: 'more-practice', feedback: 'discuss' });
    expect(applyReview(initial, { kind: 'feedback', value: 'discuss' }, 'tutor')).toBe(initial);
  });
});
