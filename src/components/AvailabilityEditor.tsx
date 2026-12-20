import { useState } from 'react';
import type { Person } from '../modules/participants/types';
import { validateWindows, type AvailabilityException, type AvailabilityWindow } from '../modules/availability/types';
import { weekdays } from '../modules/availability/format';

type Availability = Pick<Person, 'availability' | 'exceptions'>;

function overlaps(windows: { start: string; end: string }[]): boolean {
  const sorted = [...windows].sort((a, b) => a.start.localeCompare(b.start));
  return sorted.some((window, index) => index > 0 && sorted[index - 1].end > window.start);
}

export function AvailabilityEditor({ person, onSave }: { person: Person; onSave: (value: Availability) => Promise<void> }) {
  const [weekly, setWeekly] = useState<AvailabilityWindow[]>(() => structuredClone(person.availability));
  const [exceptions, setExceptions] = useState<AvailabilityException[]>(() => structuredClone(person.exceptions));
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const updateWeekly = (index: number, change: Partial<AvailabilityWindow>) => {
    setMessage('');
    setWeekly((old) => old.map((w, i) => i === index ? { ...w, ...change } : w));
  };
  const updateException = (index: number, change: Partial<AvailabilityException>) => {
    setMessage('');
    setExceptions((old) => old.map((entry, i) => i === index ? { ...entry, ...change } : entry));
  };
  async function save() {
    const invalid = validateWindows(weekly) || exceptions.map((e) => validateWindows(e.windows)).find(Boolean);
    const duplicateDate = new Set(exceptions.map((e) => e.date)).size !== exceptions.length;
    const overlap = weekdays.some((_, day) => overlaps(weekly.filter((w) => w.weekday === day))) ||
      exceptions.some((e) => overlaps(e.windows));
    if (invalid || duplicateDate || overlap || exceptions.some((e) => !/^\d{4}-\d{2}-\d{2}$/.test(e.date))) {
      setError(true);
      setMessage(invalid || (duplicateDate ? 'Use each exception date only once.' : overlap ? 'Windows on the same day must not overlap.' : 'Choose a date for every exception.'));
      return;
    }
    try {
      await onSave({ availability: weekly, exceptions });
      setError(false);
      setMessage('Availability saved. Match suggestions now use these times.');
    } catch (error) {
      setError(true);
      setMessage(error instanceof Error ? error.message : 'Could not save availability.');
    }
  }
  return <div className="editor-stack">
    <section className="panel editor-panel">
      <div className="panel-heading"><div><h2>Weekly availability</h2><p>These windows repeat each week in the program time zone.</p></div></div>
      {weekdays.map((day, weekday) => <div className="availability-day" key={day}>
        <strong>{day}</strong>
        <div className="window-list">
          {weekly.map((window, index) => window.weekday === weekday && <div className="window-row" key={index}>
            <input type="time" aria-label={`${day} start time`} value={window.start} onChange={(e) => updateWeekly(index, { start: e.target.value })}/>
            <span>to</span>
            <input type="time" aria-label={`${day} end time`} value={window.end} onChange={(e) => updateWeekly(index, { end: e.target.value })}/>
            <button className="quiet-button" onClick={() => { setWeekly(weekly.filter((_, i) => i !== index)); setMessage(''); }}>Remove</button>
          </div>)}
          {!weekly.some((w) => w.weekday === weekday) && <span className="muted">Unavailable</span>}
        </div>
        <button className="small-button" onClick={() => { setWeekly([...weekly, { weekday, start: '15:00', end: '16:00' }]); setMessage(''); }}>+ Add window</button>
      </div>)}
    </section>
    <section className="panel editor-panel">
      <div className="panel-heading"><div><h2>Date exceptions</h2><p>Replace the weekly windows on a specific date. An empty list means unavailable.</p></div></div>
      {exceptions.length === 0 && <p className="editor-hint">No date exceptions yet.</p>}
      {exceptions.map((entry, index) => <div className="exception-row" key={index}>
        <div className="window-row">
          <label>Date <input type="date" value={entry.date} onChange={(e) => updateException(index, { date: e.target.value })}/></label>
          <button className="quiet-button" onClick={() => { setExceptions(exceptions.filter((_, i) => i !== index)); setMessage(''); }}>Remove exception</button>
        </div>
        {entry.windows.map((window, wi) => <div className="window-row" key={wi}>
          <input type="time" aria-label="Exception start time" value={window.start} onChange={(e) => updateException(index, { windows: entry.windows.map((w, j) => j === wi ? { ...w, start: e.target.value } : w) })}/>
          <span>to</span>
          <input type="time" aria-label="Exception end time" value={window.end} onChange={(e) => updateException(index, { windows: entry.windows.map((w, j) => j === wi ? { ...w, end: e.target.value } : w) })}/>
          <button className="quiet-button" onClick={() => updateException(index, { windows: entry.windows.filter((_, j) => j !== wi) })}>Remove</button>
        </div>)}
        {!entry.windows.length && <span className="muted">Unavailable all day</span>}
        <button className="small-button" onClick={() => updateException(index, { windows: [...entry.windows, { start: '15:00', end: '16:00' }] })}>+ Add window</button>
      </div>)}
      <button className="small-button" onClick={() => { setExceptions([...exceptions, { date: '', windows: [] }]); setMessage(''); }}>+ Add date exception</button>
    </section>
    <div className="editor-actions">
      <button className="primary-button" onClick={save}>Save availability</button>
      {message && <span role={error ? 'alert' : 'status'} className={error ? 'form-error' : 'form-success'}>{message}</span>}
    </div>
  </div>;
}
