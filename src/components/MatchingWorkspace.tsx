import { useState } from 'react';
import { Avatar } from './Avatar';
import { approveMatch, openRequests, suggestTutors, type MatchContext, type MatchRequest } from '../modules/matching/engine';
import type { Partnership } from '../modules/matching/types';

export function MatchingWorkspace({ context, onApprove }: {
  context: MatchContext;
  onApprove: (partnership: Partnership) => Promise<void>;
}) {
  const requests = openRequests(context.people, context.partnerships);
  const [selectedKey, setSelectedKey] = useState('');
  const [tutorId, setTutorId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = (r: MatchRequest) => `${r.tuteeId}:${r.subject}`;
  const request = requests.find((r) => key(r) === selectedKey) ?? requests[0];
  const candidates = request ? suggestTutors(request, context) : [];
  const candidate = candidates.find((c) => c.tutor.id === tutorId) ?? candidates[0];
  const findPerson = (id: string) => context.people.find((p) => p.id === id)!;
  const format = (instant: number) => new Intl.DateTimeFormat('en-US', {
    timeZone: context.timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(instant));
  async function approve() {
    if (!request || !candidate) return;
    const id = `p-${request.tuteeId}-${request.subject}-${Date.now()}`;
    const partnership = approveMatch(request, candidate.tutor.id, context, id);
    if (!partnership) { setError('This match is no longer available. Review the updated suggestions.'); return; }
    setBusy(true);
    setError('');
    try {
      await onApprove(partnership);
      setNotice(`Partnership approved for ${findPerson(request.tuteeId).name} and ${candidate.tutor.name}.`);
      setSelectedKey('');
      setTutorId('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not approve this partnership.');
    } finally { setBusy(false); }
  }
  return <div className="matching-layout">
    <section className="panel">
      <div className="panel-heading"><div><h2>Waiting for a match</h2><p>{requests.length} subject requests</p></div></div>
      {requests.length ? <div className="request-list">{requests.map((r) => {
        const person = findPerson(r.tuteeId);
        return <button className={request && key(r) === key(request) ? 'request-card chosen' : 'request-card'} key={key(r)}
          aria-pressed={!!request && key(r) === key(request)}
          onClick={() => { setSelectedKey(key(r)); setTutorId(''); setNotice(''); setError(''); }}>
          <Avatar person={person}/><span><strong>{person.name}</strong><small>{r.subject}</small></span>
        </button>;
      })}</div> : <div className="empty">Every subject request has a partnership.</div>}
    </section>
    <section className="panel match-detail">
      <div className="panel-heading"><div><h2>Match suggestions</h2><p>Review available tutors before approving a partnership.</p></div></div>
      {notice && <p className="form-success match-notice" role="status">{notice}</p>}
      {error && <p className="form-error match-notice" role="alert">{error}</p>}
      {request && candidate ? <div className="match-body">
        <div className="match-summary"><span className="eyebrow">Request</span><strong>{findPerson(request.tuteeId).name} · {request.subject}</strong></div>
        <label className="field-label">Choose a tutor
          <select value={candidate.tutor.id} onChange={(e) => setTutorId(e.target.value)}>
            {candidates.map((c, index) => <option key={c.tutor.id} value={c.tutor.id}>{c.tutor.name} · {c.windows.length} windows{index === 0 ? ' · Suggested' : ''}</option>)}
          </select>
        </label>
        <div className="match-summary"><span className="eyebrow">Why this works</span>
          <strong>{candidate.tutor.name} offers {request.subject}</strong>
          <p className="muted">{candidate.windows.length} usable windows in the next {context.days} days, after existing sessions are considered.</p>
        </div>
        <ul className="window-preview">{candidate.windows.slice(0, 4).map((w) =>
          <li key={w.start}>{format(w.start)} – {new Intl.DateTimeFormat('en-US', { timeZone: context.timeZone, hour: 'numeric', minute: '2-digit' }).format(new Date(w.end))}</li>)}</ul>
        {candidate.windows.length > 4 && <p className="muted">+ {candidate.windows.length - 4} more windows</p>}
        <button className="primary-button" disabled={busy} onClick={approve}>{busy ? 'Approving…' : 'Approve partnership'}</button>
      </div> : <div className="empty">{request ? 'No active tutor currently has the requested subject and enough overlapping free time.' : 'Select a request when one is available.'}</div>}
    </section>
  </div>;
}
