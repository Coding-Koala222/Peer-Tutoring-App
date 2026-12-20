import type { Person } from '../participants/types';
import type { Partnership } from '../matching/types';
import type { TutoringSession } from '../scheduling/types';

const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

// iCalendar content lines are folded at 75 octets, including the continuation space.
function fold(line: string): string {
  const encoder = new TextEncoder();
  let result = '', segment = '', size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) { result += segment + '\r\n'; segment = ' '; size = 1; }
    segment += char; size += bytes;
  }
  return result + segment;
}

export function calendarFile(
  sessions: TutoringSession[], partnerships: Partnership[], people: Person[],
  reminderMinutes: number | null = null, now = new Date(),
): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maybeck//Peer Tutoring//EN', 'CALSCALE:GREGORIAN'];
  for (const session of sessions.filter((s) => s.status !== 'cancelled')) {
    const p = partnerships.find((entry) => entry.id === session.partnershipId);
    if (!p) continue;
    const names = [p.tutorId, p.tuteeId].map((id) => people.find((person) => person.id === id)?.name || 'Participant').join(' / ');
    const start = new Date(session.startsAt);
    lines.push('BEGIN:VEVENT', `UID:${session.id}@peer-tutoring.maybeck`, `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + session.durationMinutes * 60000))}`,
      `SUMMARY:${escapeText(p.subject + ' tutoring')}`, `DESCRIPTION:${escapeText(names + (session.meetingUrl ? '\n' + session.meetingUrl : ''))}`,
      `LOCATION:${escapeText(session.location)}`);
    if (session.meetingUrl) lines.push(`URL:${session.meetingUrl}`);
    if (reminderMinutes !== null && Number.isInteger(reminderMinutes) && reminderMinutes > 0) {
      lines.push('BEGIN:VALARM', `TRIGGER:-PT${reminderMinutes}M`, 'ACTION:DISPLAY', 'DESCRIPTION:Tutoring session reminder', 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadCalendar(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
