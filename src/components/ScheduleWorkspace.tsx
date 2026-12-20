import { useState } from 'react';
import type { Workspace } from '../data/workspace';
import { addDays, programDate } from '../modules/availability/calendar';
import type { Role } from '../modules/participants/types';
import { availableStarts } from '../modules/scheduling/booking';
import { bookingError } from '../modules/scheduling/booking';
import { recurrenceStarts } from '../modules/scheduling/recurrence';
import { calendarFile, downloadCalendar } from '../modules/calendar/ical';
import { googleCalendarDraft } from '../modules/calendar/googleDraft';
import type { TutoringSession } from '../modules/scheduling/types';
import { programSettings } from '../modules/program/settings';
import { SessionResponses } from './SessionResponses';

type Mutate = (path: string, method: string, body?: unknown) => Promise<void>;
const zone = programSettings.timeZone;
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: zone }).format(new Date(date));
const fullDate = (date: string) => format(date, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function ScheduleWorkspace({ workspace, role, personId, mutate }: {
  workspace: Workspace; role: Role; personId: string; mutate: Mutate;
}) {
  const manager = role === 'project-manager';
  const [editor, setEditor] = useState<{ session?: TutoringSession; kind: 'book' | 'reschedule' | 'series' } | null>(null);
  const [cancelId, setCancelId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const personName = (id: string) => workspace.people.find((p) => p.id === id)?.name || 'Participant';
  const partnership = (id: string) => workspace.partnerships.find((p) => p.id === id)!;
  const visible = workspace.sessions.filter((s) => {
    const p = partnership(s.partnershipId);
    return manager || (role === 'tutor' ? p.tutorId === personId : p.tuteeId === personId);
  }).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const requests = workspace.changeRequests.filter((r) => manager || r.personId === personId);
  const reminder = Object.hasOwn(workspace.reminderPreferences, personId) ? workspace.reminderPreferences[personId] : 15;
  const exportCalendar = (items: TutoringSession[], name: string) =>
    downloadCalendar(calendarFile(items, workspace.partnerships, workspace.people, reminder), name);

  async function run(path: string, method: string, body: unknown, message: string) {
    setBusy(true); setError(''); setNotice('');
    try {
      await mutate(path, method, body);
      setNotice(message); setEditor(null); setCancelId('');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The operation could not be completed.');
      return false;
    } finally { setBusy(false); }
  }
  function openEditor(session?: TutoringSession, series = false) {
    setError(''); setNotice(''); setCancelId('');
    setEditor({ session, kind: series ? 'series' : session ? 'reschedule' : 'book' });
  }
  async function cancel(sessionId: string) {
    if (manager) await run(`/sessions/${sessionId}`, 'PATCH', { status: 'cancelled' }, 'Session cancelled.');
    else await run('/change-requests', 'POST', { sessionId, personId, kind: 'cancel' }, 'Cancellation request sent to a Project Manager.');
  }
  return <div className="editor-stack">
    {error && <p role="alert" className="form-error">{error}</p>}
    {notice && <p role="status" className="form-success">{notice}</p>}
    <div className="editor-actions">
      {manager && !editor && <button className="primary-button" onClick={() => openEditor()}>+ Schedule session</button>}
      <button className="small-button" onClick={() => exportCalendar(visible.filter((s) => Date.parse(s.startsAt) > Date.now()), 'maybeck-tutoring.ics')}>
        Download calendar
      </button>
    </div>
    <section className="panel settings-panel">
      <label className="field-label">My reminder preference
        <select value={reminder ?? 'off'} disabled={busy} onChange={(e) => run(`/people/${personId}/reminders`, 'PATCH',
          { minutes: e.target.value === 'off' ? null : Number(e.target.value) }, 'Reminder preference saved.')}>
          <option value="off">Off</option>
          {[5, 15, 30, 60, 120].map((m) => <option key={m} value={m}>{m} minutes before</option>)}
        </select>
      </label>
      <p className="muted">Reminders appear while the app is open and are included in calendar downloads.</p>
    </section>
    {editor && <BookingEditor key={editor.session?.id ?? 'new'} workspace={workspace} session={editor.session}
      manager={manager} busy={busy} seriesMode={editor.kind === 'series'}
      onClose={() => setEditor(null)}
      onSave={async (partnershipId, startsAt, durationMinutes, location, recurrence) => {
        if (!manager && editor.session) {
          await run('/change-requests', 'POST', { sessionId: editor.session.id, personId, kind: 'reschedule', startsAt }, 'Rescheduling request sent to a Project Manager.');
        } else if (editor.kind === 'series' && editor.session?.seriesId) {
          await run(`/series/${editor.session.seriesId}`, 'PATCH', {
            fromSessionId: editor.session.id, startsAt, durationMinutes, location,
          }, 'Future series occurrences updated. Individual changes were preserved.');
        } else if (editor.session) {
          await run(`/sessions/${editor.session.id}`, 'PATCH', { startsAt, durationMinutes, location }, 'Session rescheduled.');
        } else if (recurrence) {
          await run('/series', 'POST', { partnershipId, startsAt, durationMinutes, location, ...recurrence }, 'Recurring sessions scheduled.');
        } else {
          await run('/sessions', 'POST', { partnershipId, startsAt, durationMinutes, location }, 'Session scheduled.');
        }
      }}/>}
    <section className="panel editor-panel">
      <div className="panel-heading"><div><h2>Session schedule</h2><p>Times shown in {zone}</p></div></div>
      {!visible.length && <div className="empty">No sessions yet.</div>}
      {visible.map((session) => {
        const p = partnership(session.partnershipId);
        return <div className="schedule-row" key={session.id}>
          <div><strong>{p.subject}</strong><p className="muted">{personName(p.tutorId)} · {personName(p.tuteeId)}</p>
            <p className="muted">{fullDate(session.startsAt)} · {session.durationMinutes} min · {session.location}</p>
            {session.seriesId && <span className="badge active">{session.isException ? 'Changed occurrence' : 'Recurring'}</span>}
            {session.status !== 'cancelled' && Date.parse(session.startsAt) > Date.now() &&
              <SessionResponses session={session} workspace={workspace} personId={personId} manager={manager}
                participates={[p.tutorId, p.tuteeId].includes(personId)} busy={busy}
                respond={(action) => run(`/sessions/${session.id}/respond`, 'POST', { personId, action },
                  action === 'attend' ? 'Attendance confirmed.' : action === 'unavailable' ?
                    'Time marked unavailable in your availability.' : 'Meet link requested.')}
                setMeeting={(url) => run(`/sessions/${session.id}/meeting`, 'PATCH', { url }, 'Meet link saved.')}/>}</div>
          {session.status === 'cancelled' ? <span className="badge waiting">Cancelled</span> :
            <div className="schedule-actions">
              {cancelId === session.id ? <>
                <button className="small-button" disabled={busy} onClick={() => cancel(session.id)}>{manager ? 'Confirm cancellation' : 'Confirm request'}</button>
                {manager && session.seriesId && <button className="small-button" disabled={busy}
                  onClick={() => run(`/series/${session.seriesId}`, 'PATCH', { fromSessionId: session.id, action: 'cancel' }, 'Future occurrences cancelled.')}>
                  Cancel this and future
                </button>}
                <button className="quiet-button" onClick={() => setCancelId('')}>Back</button>
              </> : <>
                <button className="small-button" onClick={() => openEditor(session)}>{manager ? 'Reschedule' : 'Request new time'}</button>
                {manager && session.seriesId && !session.isException &&
                  <button className="small-button" onClick={() => openEditor(session, true)}>Edit future series</button>}
                <button className="quiet-button" onClick={() => exportCalendar([session], 'tutoring-session.ics')}>Calendar file</button>
                <a className="text-link" href={googleCalendarDraft(session, p, zone)} target="_blank" rel="noreferrer">
                  Open Google Calendar
                </a>
                <button className="quiet-button" onClick={() => { setCancelId(session.id); setEditor(null); }}>{manager ? 'Cancel' : 'Request cancellation'}</button>
              </>}
            </div>}
        </div>;
      })}
    </section>
    <section className="panel editor-panel">
      <div className="panel-heading"><div><h2>Change requests</h2><p>{manager ? 'Review participant requests.' : 'Your submitted requests.'}</p></div></div>
      {!requests.length && <div className="empty">No change requests yet.</div>}
      {requests.map((request) => {
        const session = workspace.sessions.find((s) => s.id === request.sessionId);
        const p = session && partnership(session.partnershipId);
        return <div className="schedule-row" key={request.id}>
          <div><strong>{request.kind === 'cancel' ? 'Cancellation' : 'Reschedule'} request</strong>
            <p className="muted">{personName(request.personId)} · {p?.subject} · {session && fullDate(session.startsAt)}</p>
            {request.startsAt && <p className="muted">Requested {fullDate(request.startsAt)}</p>}</div>
          {manager && request.status === 'pending' ? <div className="schedule-actions">
            <button className="small-button" disabled={busy} onClick={() => run(`/change-requests/${request.id}`, 'PATCH', { status: 'approved' }, 'Request approved.')}>Approve</button>
            <button className="quiet-button" disabled={busy} onClick={() => run(`/change-requests/${request.id}`, 'PATCH', { status: 'declined' }, 'Request declined.')}>Decline</button>
          </div> : <span className="badge waiting">{request.status}</span>}
        </div>;
      })}
    </section>
  </div>;
}

function BookingEditor({ workspace, session, manager, busy, seriesMode, onClose, onSave }: {
  workspace: Workspace; session?: TutoringSession; manager: boolean; busy: boolean; seriesMode: boolean;
  onClose: () => void;
  onSave: (partnershipId: string, startsAt: string, durationMinutes: number, location: string,
    recurrence?: { intervalWeeks: number; count: number }) => Promise<void>;
}) {
  const active = workspace.partnerships.filter((p) => p.status === 'active');
  const [partnershipId, setPartnershipId] = useState(session?.partnershipId || active[0]?.id || '');
  const [date, setDate] = useState(session ? programDate(new Date(session.startsAt), zone) : addDays(programDate(new Date(), zone), 1));
  const [duration, setDuration] = useState(session?.durationMinutes || programSettings.sessionDurationMinutes);
  const [location, setLocation] = useState(session?.location || '');
  const [chosen, setChosen] = useState(session?.startsAt || '');
  const [repeat, setRepeat] = useState(false);
  const [intervalWeeks, setIntervalWeeks] = useState(1);
  const [count, setCount] = useState(4);
  const context = { ...workspace, timeZone: zone };
  const starts = availableStarts(partnershipId, date, duration, context, session?.id).filter((s) => Date.parse(s) > Date.now());
  const selected = starts.includes(chosen) ? chosen : starts[0] || '';
  let preview: string[] = [];
  let recurrenceError = '';
  if (repeat && selected && !session) {
    try {
      preview = recurrenceStarts(selected, intervalWeeks, count, zone);
      const check = { ...context, sessions: [...context.sessions] };
      for (const start of preview) {
        const error = bookingError(partnershipId, start, duration, check);
        if (error) { recurrenceError = `${fullDate(start)} · ${error}`; break; }
        check.sessions.push({ id: 'preview-' + start, partnershipId, startsAt: start, durationMinutes: duration, location });
      }
    } catch (error) { recurrenceError = error instanceof Error ? error.message : 'Invalid recurrence.'; }
  }
  const name = (id: string) => workspace.people.find((p) => p.id === id)?.name || 'Participant';
  function findNext() {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : programDate(new Date(), zone);
    for (let i = 1; i <= 14; i++) {
      const next = addDays(base, i);
      if (availableStarts(partnershipId, next, duration, context, session?.id).some((s) => Date.parse(s) > Date.now())) { setDate(next); setChosen(''); return; }
    }
  }
  return <section className="panel editor-panel booking-editor">
    <div className="panel-heading"><div><h2>{seriesMode ? 'Edit future series' : session ? (manager ? 'Reschedule session' : 'Request a new time') : 'Schedule a session'}</h2>
      <p>Choose a time when both participants are available.</p></div></div>
    <form className="booking-form" onSubmit={(e) => {
      e.preventDefault();
      if (selected && !recurrenceError) void onSave(partnershipId, selected, duration, location, repeat && !session ? { intervalWeeks, count } : undefined);
    }}>
      <label className="field-label">Partnership
        <select value={partnershipId} disabled={!!session} onChange={(e) => { setPartnershipId(e.target.value); setChosen(''); }}>
          {active.map((p) => <option key={p.id} value={p.id}>{p.subject} · {name(p.tutorId)} / {name(p.tuteeId)}</option>)}
        </select></label>
      <div className="form-columns">
        <label className="field-label">Date <input type="date" required min={programDate(new Date(), zone)} value={date} onChange={(e) => { setDate(e.target.value); setChosen(''); }}/></label>
        <label className="field-label">Duration (minutes)
          <input type="number" min="5" max="240" value={duration} disabled={!manager} onChange={(e) => setDuration(Number(e.target.value))}/></label>
      </div>
      <label className="field-label">Available start time
        <select value={selected} onChange={(e) => setChosen(e.target.value)} disabled={!starts.length}>
          {!starts.length && <option value="">No available times on this date</option>}
          {starts.map((start) => <option value={start} key={start}>{format(start, { hour: 'numeric', minute: '2-digit' })}</option>)}
        </select></label>
      {!starts.length && <button type="button" className="small-button" onClick={findNext}>Find next available day</button>}
      {manager && <label className="field-label">Location
        <input value={location} maxLength={120} placeholder="e.g. Library · Room 2" onChange={(e) => setLocation(e.target.value)}/></label>}
      {manager && !session && <label className="repeat-toggle"><input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)}/> Repeat weekly</label>}
      {repeat && !session && <div className="form-columns">
        <label className="field-label">Every (weeks)<select value={intervalWeeks} onChange={(e) => setIntervalWeeks(Number(e.target.value))}>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <label className="field-label">Number of sessions<input type="number" min="2" max="52" value={count} onChange={(e) => setCount(Number(e.target.value))}/></label>
      </div>}
      {preview.length > 0 && <p className="muted">{preview.length} sessions, ending {fullDate(preview[preview.length - 1])}.</p>}
      {recurrenceError && <p role="alert" className="form-error">{recurrenceError}</p>}
      {seriesMode && <p className="muted">Updates apply to future regular occurrences. Individually changed occurrences stay as they are.</p>}
      <div className="editor-actions">
        <button className="primary-button" disabled={!selected || busy || !!recurrenceError}>{manager ? (seriesMode ? 'Save future series' : session ? 'Save new time' : repeat ? 'Create series' : 'Create session') : 'Send request'}</button>
        <button type="button" className="quiet-button" onClick={onClose}>Close</button>
      </div>
    </form>
  </section>;
}
