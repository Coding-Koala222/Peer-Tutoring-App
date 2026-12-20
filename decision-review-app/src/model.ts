export type Status = 'pending' | 'needs-info' | 'deferred' | 'decided';
export type Priority = 'high' | 'medium' | 'low';
export interface DecisionDraft {
  id: string;
  title: string;
  question: string;
  category: string;
  priority: Priority;
  context: string;
  options: string[];
  recommendation: string;
  suggestedOwner: string;
  tasks: string[];
}
export interface Review extends DecisionDraft {
  status: Status;
  outcome: string;
  owner: string;
  notes: string;
  followUp: string;
  selected: boolean;
}
export interface Meeting {
  title: string;
  date: string;
}
export interface Snapshot extends Meeting {
  id: string;
  finalizedAt: string;
  reviews: Review[];
}
export interface Store {
  version: 1;
  meeting: Meeting;
  reviews: Review[];
  history: Snapshot[];
}

export const statusLabels: Record<Status, string> = {
  pending: 'Pending', 'needs-info': 'Needs information', deferred: 'Deferred', decided: 'Decided',
};
export const emptyReview = (draft: DecisionDraft): Review => ({
  ...draft, status: 'pending', outcome: '', owner: '', notes: '', followUp: '', selected: false,
});

const sample: DecisionDraft[] = [
  {
    id: 'P04', title: 'Tutors per subject',
    question: 'Can a tutee have more than one active tutor for a subject?',
    category: 'Matching', priority: 'high',
    context: 'This determines how many partnerships can be active for one subject.',
    options: ['One active tutor per subject', 'Multiple active tutors', 'Case-by-case review'],
    recommendation: 'Start with one active tutor per subject.',
    suggestedOwner: 'Project Manager',
    tasks: ['Review partnership validation against the approved rule.', 'Update matching tests and project documentation.'],
  },
  {
    id: 'S04', title: 'Attendance records',
    question: 'Should the program record actual attendance separately from a promise to attend?',
    category: 'Scheduling', priority: 'medium',
    context: 'Attendance confirmations currently indicate a participant plans to attend.',
    options: ['Record actual attendance', 'Keep confirmations only', 'Revisit after the pilot'],
    recommendation: 'Discuss whether actual attendance is needed for the pilot.',
    suggestedOwner: 'Program lead',
    tasks: ['Document the agreed attendance workflow.', 'Update the relevant tests and decision register.'],
  },
  {
    id: 'S05', title: 'Calendar ownership',
    question: 'Which account should own calendar events?',
    category: 'Calendars', priority: 'high',
    context: 'The prototype opens calendar drafts for manual saving.',
    options: ['School program account', 'Individual organizer account', 'Continue manual drafts'],
    recommendation: 'Confirm the school’s preferred ownership model before live sending.',
    suggestedOwner: 'Program lead',
    tasks: ['Update the calendar plan with the approved ownership model.', 'Document remaining implementation dependencies.'],
  },
];

export function initialStore(): Store {
  return { version: 1, meeting: { title: 'School decision review', date: '' }, reviews: sample.map(emptyReview), history: [] };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const stringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');

function readDraft(value: unknown): DecisionDraft {
  if (!isObject(value)) throw new Error('Each decision must be an object.');
  for (const key of ['id', 'title', 'question', 'category', 'context', 'recommendation', 'suggestedOwner']) {
    if (typeof value[key] !== 'string') throw new Error('Decision field "' + key + '" must be text.');
  }
  if (!String(value.id).trim() || !String(value.title).trim() || !String(value.question).trim())
    throw new Error('Each decision needs an ID, title and question.');
  if (!/^[A-Za-z0-9_-]+$/.test(String(value.id))) throw new Error('Decision IDs may contain letters, numbers, underscores and hyphens.');
  if (!['high', 'medium', 'low'].includes(String(value.priority)) || !stringList(value.options) || !stringList(value.tasks))
    throw new Error('Check decision priority, options and tasks.');
  return {
    id: String(value.id), title: String(value.title), question: String(value.question),
    category: String(value.category), priority: value.priority as Priority,
    context: String(value.context), options: value.options, recommendation: String(value.recommendation),
    suggestedOwner: String(value.suggestedOwner), tasks: value.tasks,
  };
}

export function parseDrafts(value: unknown): DecisionDraft[] {
  if (!isObject(value) || value.version !== 1 || !Array.isArray(value.decisions))
    throw new Error('Choose a version 1 decision draft file with a decisions list.');
  const drafts = value.decisions.map(readDraft);
  if (new Set(drafts.map((draft) => draft.id)).size !== drafts.length) throw new Error('Duplicate IDs in the file.');
  return drafts;
}

// Add project questions without replacing any existing school review or history.
export function mergeDrafts(store: Store, drafts: DecisionDraft[]): Store {
  const existing = new Set(store.reviews.map((review) => review.id));
  const added = drafts.filter((draft) => !existing.has(draft.id)).map(emptyReview);
  return added.length ? { ...store, reviews: [...store.reviews, ...added] } : store;
}

function readReview(value: unknown): Review {
  const draft = readDraft(value);
  if (!isObject(value) || !['pending', 'needs-info', 'deferred', 'decided'].includes(String(value.status)) ||
    !['outcome', 'owner', 'notes', 'followUp'].every((key) => typeof value[key] === 'string') ||
    typeof value.selected !== 'boolean') throw new Error('Invalid review record.');
  return { ...draft, status: value.status as Status, outcome: String(value.outcome), owner: String(value.owner),
    notes: String(value.notes), followUp: String(value.followUp), selected: value.selected };
}

export function parseStore(value: unknown): Store {
  if (!isObject(value) || value.version !== 1 || !isObject(value.meeting) ||
    typeof value.meeting.title !== 'string' || typeof value.meeting.date !== 'string' ||
    !Array.isArray(value.reviews) || !Array.isArray(value.history)) throw new Error('Invalid meeting backup.');
  const reviews = value.reviews.map(readReview);
  if (new Set(reviews.map((review) => review.id)).size !== reviews.length) throw new Error('Duplicate review IDs.');
  const history = value.history.map((entry: unknown): Snapshot => {
    if (!isObject(entry) || typeof entry.id !== 'string' || typeof entry.title !== 'string' ||
      typeof entry.date !== 'string' || typeof entry.finalizedAt !== 'string' || !Array.isArray(entry.reviews))
      throw new Error('Invalid meeting history.');
    return { id: entry.id, title: entry.title, date: entry.date, finalizedAt: entry.finalizedAt, reviews: entry.reviews.map(readReview) };
  });
  return { version: 1, meeting: { title: value.meeting.title, date: value.meeting.date }, reviews, history };
}

export function finalizeErrors(store: Store): string[] {
  const errors: string[] = [];
  if (!store.meeting.title.trim() || !store.meeting.date) errors.push('Enter a meeting title and date.');
  const agenda = store.reviews.filter((review) => review.selected);
  if (!agenda.length) errors.push('Add at least one decision to the agenda.');
  for (const review of agenda) {
    if (review.status === 'decided' && (!review.outcome.trim() || !review.owner.trim()))
      errors.push(review.id + ' needs an approved outcome and decision owner.');
    if (review.status === 'decided' && !review.tasks.some((task) => task.trim()))
      errors.push(review.id + ' needs at least one implementation or documentation task.');
  }
  return errors;
}

export function createSnapshot(store: Store, id: string, now: string): Snapshot {
  const errors = finalizeErrors(store);
  if (errors.length) throw new Error(errors.join(' '));
  return structuredClone({ ...store.meeting, id, finalizedAt: now, reviews: store.reviews.filter((review) => review.selected) });
}

export function decisionMarkdown(snapshot: Snapshot): string {
  const lines = ['# School decision summary', '', 'Meeting: ' + snapshot.title, 'Date: ' + snapshot.date, ''];
  for (const review of snapshot.reviews) {
    lines.push('## ' + review.id + ' — ' + review.title, '', 'Question: ' + review.question,
      'Status: ' + statusLabels[review.status]);
    if (review.status === 'decided') lines.push('Approved decision: ' + review.outcome, 'Decision owner: ' + review.owner);
    else lines.push('Discussion outcome: ' + (review.outcome || 'No decision approved.'));
    if (review.notes) lines.push('Notes: ' + review.notes);
    if (review.followUp) lines.push('Follow-up date: ' + review.followUp);
    lines.push('');
  }
  return lines.join('\n');
}

export function taskMarkdown(snapshot: Snapshot): string {
  const lines = ['# Implementation tasks', '', 'Meeting: ' + snapshot.title, 'Date: ' + snapshot.date, '',
    'Implement only the approved decisions below. Preserve unresolved questions in pending-decisions.md.', ''];
  const approved = snapshot.reviews.filter((review) => review.status === 'decided');
  if (!approved.length) lines.push('No approved implementation tasks.', '');
  for (const review of approved) {
    lines.push('## ' + review.id + ' — ' + review.title, '', 'Approved decision: ' + review.outcome,
      'Decision owner: ' + review.owner, '');
    for (const task of review.tasks.filter((entry) => entry.trim())) lines.push('- [ ] ' + task.trim());
    lines.push('- [ ] Update pending-decisions.md with the school decision and record implementation progress.',
      '- [ ] Update relevant plans and tests, then record verification results.', '');
  }
  return lines.join('\n');
}
