import { useState } from 'react';
import type { Workspace } from '../data/workspace';
import type { TutoringSession } from '../modules/scheduling/types';

export function SessionResponses({ session, workspace, personId, manager, participates, busy, respond, setMeeting }: {
  session: TutoringSession; workspace: Workspace; personId: string; manager: boolean;
  participates: boolean; busy: boolean;
  respond: (action: 'attend' | 'unavailable' | 'meet') => Promise<boolean>;
  setMeeting: (url: string) => Promise<boolean>;
}) {
  const [url, setUrl] = useState('');
  const [editingLink, setEditingLink] = useState(false);
  const responses = workspace.sessionResponses.filter((r) => r.sessionId === session.id);
  const mine = responses.find((r) => r.personId === personId);
  const requested = responses.some((r) => r.meetRequested);
  const name = (id: string) => workspace.people.find((p) => p.id === id)?.name || 'Participant';
  return <div className="session-responses">
    {manager && responses.filter((r) => r.attendance).map((r) =>
      <p className="muted" key={r.personId}>{name(r.personId)} · {r.attendance === 'attending' ? 'Attending' : 'Time unavailable'}</p>)}
    {!manager && mine?.attendance && <p className="muted">{mine.attendance === 'attending' ? 'You confirmed attendance.' : 'You marked this time unavailable.'}</p>}
    {requested && !session.meetingUrl && <p className="muted">Google Meet link requested.</p>}
    {session.meetingUrl && <a className="text-link" href={session.meetingUrl} target="_blank" rel="noreferrer">Join Google Meet</a>}
    <div className="schedule-actions">
      {participates && <>
        <button className="small-button" disabled={busy || mine?.attendance === 'attending'} onClick={() => respond('attend')}>Confirm attendance</button>
        <button className="quiet-button" disabled={busy || mine?.attendance === 'unavailable'} onClick={() => respond('unavailable')}>Mark time unavailable</button>
      </>}
      {!session.meetingUrl && <button className="quiet-button" disabled={busy || !!mine?.meetRequested} onClick={() => respond('meet')}>Request Meet link</button>}
      {manager && <button className="quiet-button" onClick={() => { setUrl(session.meetingUrl || ''); setEditingLink(!editingLink); }}>
        {session.meetingUrl ? 'Edit Meet link' : 'Add Meet link'}
      </button>}
    </div>
    {participates && <small className="muted">Marking time unavailable updates your availability for that date. The session stays scheduled until a Project Manager changes it.</small>}
    {editingLink && <form className="window-row" onSubmit={async (e) => {
      e.preventDefault();
      if (await setMeeting(url)) setEditingLink(false);
    }}>
      <label className="field-label">Google Meet URL
        <input type="url" required placeholder="https://meet.google.com/…" value={url} onChange={(e) => setUrl(e.target.value)}/></label>
      <button className="small-button" disabled={busy}>Save link</button>
      <button type="button" className="quiet-button" onClick={() => setEditingLink(false)}>Close</button>
    </form>}
  </div>;
}
