import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createSnapshot, decisionMarkdown, finalizeErrors, initialStore, mergeDrafts, parseDrafts, parseStore, taskMarkdown } from './model';

describe('decision review handoff', () => {
  it('requires an agenda and meeting date', () => {
    expect(finalizeErrors(initialStore())).toHaveLength(2);
  });
  it('requires an outcome, owner and tasks for decided items', () => {
    const store = initialStore();
    store.meeting.date = '2026-12-20';
    Object.assign(store.reviews[0], { selected: true, status: 'decided', tasks: [] });
    expect(finalizeErrors(store)).toHaveLength(2);
  });
  it('exports approved tasks only and preserves unresolved decisions', () => {
    const store = initialStore();
    store.meeting.date = '2026-12-20';
    Object.assign(store.reviews[0], { selected: true, status: 'decided', outcome: 'One tutor', owner: 'Program lead' });
    store.reviews[1].selected = true;
    const snapshot = createSnapshot(store, 'meeting-1', '2026-12-20T12:00:00Z');
    store.reviews[0].outcome = 'Changed later';
    expect(decisionMarkdown(snapshot)).toContain('Approved decision: One tutor');
    expect(decisionMarkdown(snapshot)).toContain('Status: Pending');
    expect(taskMarkdown(snapshot)).toContain('P04');
    expect(taskMarkdown(snapshot)).not.toContain('S04');
  });
  it('round trips workspace backups and imports drafts without approval', () => {
    const store = initialStore();
    expect(parseStore(JSON.parse(JSON.stringify(store)))).toEqual(store);
    const draft = store.reviews[0];
    const imported = parseDrafts({ version: 1, decisions: [draft] });
    expect(imported[0]).not.toHaveProperty('status');
    expect(() => parseDrafts({ version: 1, decisions: [draft, draft] })).toThrow('Duplicate');
  });
  it('rejects incomplete draft files and invalid backups', () => {
    expect(() => parseDrafts({ version: 1, decisions: [{ id: 'P01' }] })).toThrow();
    expect(() => parseStore({ version: 1 })).toThrow();
  });
  it('ships a pending full-workspace backup in the suggested priority order', () => {
    const workspace = parseStore(JSON.parse(readFileSync(new URL('../prioritized-local-workspace.json', import.meta.url), 'utf8')));
    const drafts = parseDrafts(JSON.parse(readFileSync(new URL('../public/project-decision-drafts.json', import.meta.url), 'utf8')));
    const rankOrder = [
      'V04', 'V05', 'V01', 'V02', 'V06', 'V03', 'O05', 'O06', 'O01', 'O02',
      'P01', 'P02', 'P04', 'P05', 'P06', 'S01', 'S02', 'S03', 'P03', 'S05',
      'S06', 'S07', 'S08', 'S04', 'O03', 'O04', 'F01', 'F02', 'F03', 'F04', 'F05',
    ];
    expect(workspace.reviews.map(({ id }) => id)).toEqual(rankOrder);
    expect(workspace.reviews.every((review) => review.status === 'pending' && !review.selected &&
      !review.outcome && !review.owner && !review.notes && !review.followUp)).toBe(true);
    expect(workspace.history).toEqual([]);
    expect(workspace.reviews.map(({ id, title, question, priority }) => ({ id, title, question, priority })))
      .toEqual(drafts.map(({ id, title, question, priority }) => ({ id, title, question, priority })));
  });
  it('adds missing project questions while preserving saved decisions', () => {
    const store = initialStore();
    store.reviews[0].status = 'decided';
    store.reviews[0].outcome = 'School-approved outcome';
    const merged = mergeDrafts(store, [store.reviews[0], { ...store.reviews[0], id: 'P99' }]);
    expect(merged.reviews).toHaveLength(4);
    expect(merged.reviews[0].outcome).toBe('School-approved outcome');
    expect(merged.reviews[3].status).toBe('pending');
    expect(mergeDrafts(merged, [store.reviews[0]])).toBe(merged);
  });
});
