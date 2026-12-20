import type { Person } from '../modules/participants/types';
import type { Partnership } from '../modules/matching/types';
import type { TutoringSession } from '../modules/scheduling/types';
import { programSettings } from '../modules/program/settings';
import type { AvailabilityWindow } from '../modules/availability/types';

function weekly(days: number[], start: string, end: string): AvailabilityWindow[] {
  return days.map((weekday) => ({ weekday, start, end }));
}

export const people: Person[] = [
  { id: 'maya', name: 'Maya Chen', roles: ['project-manager', 'tutor'], offers: ['Mathematics'], needs: [], availability: weekly([1, 3], '15:00', '17:00'), color: 'lavender' },
  { id: 'alex', name: 'Alex Rivera', roles: ['tutor', 'tutee'], offers: ['Biology'], needs: ['Chemistry'], availability: weekly([2, 4], '15:00', '17:00'), color: 'peach' },
  { id: 'jordan', name: 'Jordan Lee', roles: ['tutee'], offers: [], needs: ['Mathematics'], availability: weekly([1, 3], '15:00', '16:30'), color: 'sky' },
  { id: 'sam', name: 'Sam Patel', roles: ['tutee'], offers: [], needs: ['Mathematics'], availability: weekly([3, 5], '14:30', '16:00'), color: 'mint' },
  { id: 'avery', name: 'Avery Brooks', roles: ['tutee'], offers: [], needs: ['Biology'], availability: weekly([2, 4], '15:00', '16:00'), color: 'rose' },
  { id: 'noah', name: 'Noah Williams', roles: ['tutee'], offers: [], needs: ['Writing'], availability: weekly([1, 4], '15:00', '17:00'), color: 'sand' },
  { id: 'ella', name: 'Ella Morgan', roles: ['tutee'], offers: [], needs: ['Chemistry'], availability: weekly([2, 5], '14:00', '16:00'), color: 'lavender' },
  { id: 'liam', name: 'Liam Park', roles: ['tutee'], offers: [], needs: ['History'], availability: weekly([1, 3], '15:00', '16:00'), color: 'sky' },
  { id: 'zoe', name: 'Zoe Martinez', roles: ['tutor'], offers: ['Writing', 'History'], needs: [], availability: weekly([1, 4], '15:00', '17:00'), color: 'rose' },
  { id: 'owen', name: 'Owen Kim', roles: ['tutor'], offers: ['Chemistry'], needs: [], availability: weekly([2, 5], '14:00', '16:00'), color: 'mint' },
].map((person) => ({ ...person, active: true, exceptions: [] })) as Person[];

export const partnerships: Partnership[] = [
  { id: 'p1', tutorId: 'maya', tuteeId: 'jordan', subject: 'Mathematics', status: 'active' },
  { id: 'p2', tutorId: 'maya', tuteeId: 'sam', subject: 'Mathematics', status: 'active' },
  { id: 'p3', tutorId: 'alex', tuteeId: 'avery', subject: 'Biology', status: 'active' },
  { id: 'p4', tutorId: 'owen', tuteeId: 'alex', subject: 'Chemistry', status: 'active' },
];

// Find the next program-local weekday so sample sessions align with availability.
function demoStart(weekday: number, hour: number, minute: number): string {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: programSettings.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(today.find((p) => p.type === type)?.value);
  const day = new Date(Date.UTC(part('year'), part('month') - 1, part('day')));
  day.setUTCDate(day.getUTCDate() + ((weekday - day.getUTCDay() + 7) % 7 || 7));
  const offset = new Intl.DateTimeFormat('en-US', {
    timeZone: programSettings.timeZone, timeZoneName: 'shortOffset',
  }).formatToParts(new Date(day.getTime() + 12 * 3600000)).find((p) => p.type === 'timeZoneName')!.value;
  const zoneHour = Number(offset.replace('GMT', ''));
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour - zoneHour, minute)).toISOString();
}

export const sessions: TutoringSession[] = [
  { id: 's1', partnershipId: 'p1', startsAt: demoStart(1, 15, 0), durationMinutes: 45, location: 'Library · Room 2' },
  { id: 's2', partnershipId: 'p3', startsAt: demoStart(4, 15, 0), durationMinutes: 45, location: 'Learning Center' },
  { id: 's3', partnershipId: 'p2', startsAt: demoStart(3, 15, 30), durationMinutes: 45, location: 'Library · Room 1' },
  { id: 's4', partnershipId: 'p4', startsAt: demoStart(2, 15, 15), durationMinutes: 45, location: 'Science Lab' },
];

export function findPerson(id: string): Person {
  const person = people.find((entry) => entry.id === id);
  if (!person) throw new Error('Unknown fictional participant');
  return person;
}

export function unmatchedTutees(): Person[] {
  return people.filter((person) => person.roles.includes('tutee') &&
    !partnerships.some((partnership) => partnership.tuteeId === person.id && partnership.status === 'active'));
}
