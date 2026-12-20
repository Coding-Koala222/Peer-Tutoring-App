import type { Role } from '../participants/types';

export type Attendance = 'present' | 'absent' | 'excused';
export type CheckIn = 'helpful' | 'more-practice' | 'follow-up';
export type Feedback = 'working-well' | 'adjust-pairing' | 'discuss';

export interface ReviewRecord {
  partnershipId: string;
  attendance?: Attendance;
  goal?: string;
  checkIn?: CheckIn;
  feedback?: Feedback;
}

export type ReviewAction =
  | { kind: 'attendance'; value: Attendance }
  | { kind: 'goal'; value: string }
  | { kind: 'checkIn'; value: CheckIn }
  | { kind: 'feedback'; value: Feedback };

// These are illustrative choices for the fictional preview only.
export function applyReview(record: ReviewRecord, action: ReviewAction, role: Role): ReviewRecord {
  if (action.kind === 'attendance' && role === 'project-manager') return { ...record, attendance: action.value };
  if (action.kind === 'goal' && role === 'tutee') return { ...record, goal: action.value.trim().slice(0, 160) || undefined };
  if (action.kind === 'checkIn' && role === 'tutee') return { ...record, checkIn: action.value };
  if (action.kind === 'feedback' && role === 'tutee') return { ...record, feedback: action.value };
  return record;
}
