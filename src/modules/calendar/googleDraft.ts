import type { Partnership } from '../matching/types';
import type { TutoringSession } from '../scheduling/types';

// Opens a prefilled Google Calendar event for the user to review and save.
export function googleCalendarDraft(session: TutoringSession, partnership: Partnership, timeZone: string): string {
  const start = new Date(session.startsAt);
  const end = new Date(start.getTime() + session.durationMinutes * 60000);
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: partnership.subject + ' tutoring',
    dates: `${stamp(start)}/${stamp(end)}`, stz: timeZone, etz: timeZone,
    location: session.location,
    details: 'Maybeck Peer Tutoring session.' + (session.meetingUrl ? '\n' + session.meetingUrl : ''),
  });
  return 'https://calendar.google.com/calendar/r/eventedit?' + params.toString();
}
