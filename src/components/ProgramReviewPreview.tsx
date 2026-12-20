import { useState } from 'react';
import type { Workspace } from '../data/workspace';
import type { Role } from '../modules/participants/types';
import { applyReview, type Attendance, type CheckIn, type Feedback, type ReviewAction, type ReviewRecord } from '../modules/program-review/demo';

const attendanceChoices: Record<Attendance, string> = { present: 'Present', absent: 'Absent', excused: 'Excused' };
const checkInChoices: Record<CheckIn, string> = { helpful: 'Helpful', 'more-practice': 'More practice needed', 'follow-up': 'Discuss next steps' };
const feedbackChoices: Record<Feedback, string> = { 'working-well': 'Working well', 'adjust-pairing': 'Consider an adjustment', discuss: 'Request a conversation' };

export function ProgramReviewPreview({ workspace, personId, role, records, onChange, onReset }: {
  workspace: Workspace; personId: string; role: Role; records: ReviewRecord[];
  onChange: (record: ReviewRecord) => void; onReset: () => void;
}) {
  const partnerships = workspace.partnerships.filter((p) => p.status === 'active' &&
    (role === 'project-manager' || (role === 'tutor' ? p.tutorId === personId : p.tuteeId === personId)));
  const [selected, setSelected] = useState('');
  const partnership = partnerships.find((p) => p.id === selected) ?? partnerships[0];
  const record = records.find((r) => r.partnershipId === partnership?.id) ?? { partnershipId: partnership?.id ?? '' };
  const [goalDraft, setGoalDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const name = (id: string) => workspace.people.find((p) => p.id === id)?.name ?? 'Participant';
  function save(action: ReviewAction) {
    onChange(applyReview(record, action, role));
    setNotice('Preview updated for this browser session.');
  }
  return <div className="editor-stack">
    <section className="panel settings-panel">
      <h2>Fictional feature preview</h2>
      <p className="muted">Explore one sample completed session per partnership. Changes stay in memory and disappear on reload. These workflows are examples awaiting school review.</p>
      {partnerships.length ? <label className="field-label review-picker">Sample partnership
        <select value={partnership?.id ?? ''} onChange={(e) => { setSelected(e.target.value); setGoalDraft(null); setNotice(''); }}>
          {partnerships.map((p) => <option key={p.id} value={p.id}>{p.subject} · {name(p.tutorId)} / {name(p.tuteeId)}</option>)}
        </select>
      </label> : <p className="empty">No active partnerships to preview in this view.</p>}
      <button className="small-button review-reset" onClick={() => { onReset(); setGoalDraft(null); setNotice('Preview reset.'); }}>Reset preview</button>
      {notice && <p role="status" className="form-success">{notice}</p>}
    </section>
    {partnership && <>
      <section className="panel settings-panel">
        <h2>Session attendance</h2><p className="muted">Actual attendance for the sample completed session.</p>
        <p>{record.attendance ? attendanceChoices[record.attendance] : 'Not recorded'}</p>
        {role === 'project-manager' && <div className="schedule-actions">{(Object.keys(attendanceChoices) as Attendance[]).map((value) =>
          <button key={value} className="small-button" aria-pressed={record.attendance === value} onClick={() => save({ kind: 'attendance', value })}>{attendanceChoices[value]}</button>)}</div>}
      </section>
      <section className="panel settings-panel">
        <h2>Learning goal</h2><p className="muted">A short goal for this sample partnership.</p>
        {role === 'tutee' ? <form className="review-form" onSubmit={(e) => { e.preventDefault(); save({ kind: 'goal', value: goalDraft ?? record.goal ?? '' }); setGoalDraft(null); }}>
          <label className="field-label">Fictional goal <input maxLength={160} value={goalDraft ?? record.goal ?? ''} onChange={(e) => setGoalDraft(e.target.value)} placeholder="Practice explaining fractions"/></label>
          <button className="small-button">Save goal</button>
        </form> : <p>{record.goal || 'No goal recorded.'}</p>}
      </section>
      <section className="panel settings-panel">
        <h2>Session check-in</h2><p className="muted">How did the sample session go?</p>
        <p>{record.checkIn ? checkInChoices[record.checkIn] : 'No check-in recorded.'}</p>
        {role === 'tutee' && <div className="schedule-actions">{(Object.keys(checkInChoices) as CheckIn[]).map((value) =>
          <button key={value} className="small-button" aria-pressed={record.checkIn === value} onClick={() => save({ kind: 'checkIn', value })}>{checkInChoices[value]}</button>)}</div>}
      </section>
      <section className="panel settings-panel">
        <h2>Partnership feedback</h2><p className="muted">A simple signal about the sample pairing.</p>
        <p>{record.feedback ? feedbackChoices[record.feedback] : 'No feedback recorded.'}</p>
        {role === 'tutee' && <div className="schedule-actions">{(Object.keys(feedbackChoices) as Feedback[]).map((value) =>
          <button key={value} className="small-button" aria-pressed={record.feedback === value} onClick={() => save({ kind: 'feedback', value })}>{feedbackChoices[value]}</button>)}</div>}
      </section>
    </>}
  </div>;
}
