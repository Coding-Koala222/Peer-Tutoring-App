import { useEffect, useState } from 'react';
import type { Workspace } from '../data/workspace';
import { programSettings } from '../modules/program/settings';

export function ReminderBanner({ workspace, personId }: { workspace: Workspace; personId: string }) {
  const [now, setNow] = useState(Date.now);
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = Object.hasOwn(workspace.reminderPreferences, personId) ? workspace.reminderPreferences[personId] : 15;
  if (minutes === null) return null;
  const upcoming = workspace.sessions.filter((s) => {
    const p = workspace.partnerships.find((entry) => entry.id === s.partnershipId);
    const until = Date.parse(s.startsAt) - now;
    return s.status !== 'cancelled' && !dismissed.includes(s.id) && !!p &&
      [p.tutorId, p.tuteeId].includes(personId) && until > 0 && until <= minutes * 60000;
  });
  if (!upcoming.length) return null;
  return <div className="reminder-banner" role="status">
    <div><strong>Session reminder</strong>
      {upcoming.map((s) => <p key={s.id}>Tutoring at {new Intl.DateTimeFormat('en-US', {
        timeZone: programSettings.timeZone, hour: 'numeric', minute: '2-digit',
      }).format(new Date(s.startsAt))}</p>)}
    </div>
    <button className="quiet-button" onClick={() => setDismissed([...dismissed, ...upcoming.map((s) => s.id)])}>Dismiss</button>
  </div>;
}
