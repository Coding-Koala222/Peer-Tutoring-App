import { StrictMode, useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createSnapshot, decisionMarkdown, emptyReview, finalizeErrors, initialStore, mergeDrafts, parseDrafts, parseStore,
  statusLabels, taskMarkdown, type DecisionDraft, type Priority, type Review, type Snapshot, type Status, type Store,
} from './model';
import './style.css';
import { Tutorial } from './Tutorial';

const storageKey = 'maybeck-decision-review-v1';
type Tab = 'decisions' | 'agenda' | 'history' | 'tutorial';
const statuses = Object.keys(statusLabels) as Status[];

function loadStore(): Store {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? parseStore(JSON.parse(saved)) : initialStore();
  } catch { return initialStore(); }
}
function download(name: string, content: string, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportSnapshot(snapshot: Snapshot) {
  return JSON.stringify({ version: 1, meeting: { title: snapshot.title, date: snapshot.date },
    reviews: snapshot.reviews, history: [snapshot] }, null, 2);
}

function App() {
  const [store, setStore] = useState<Store>(loadStore);
  const [tab, setTab] = useState<Tab>('decisions');
  const [tutorialStep, setTutorialStep] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [newDraft, setNewDraft] = useState(false);
  const [restore, setRestore] = useState<Store | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const draftInput = useRef<HTMLInputElement>(null);
  const backupInput = useRef<HTMLInputElement>(null);
  const selected = store.reviews.find((r) => r.id === selectedId);
  const agenda = store.reviews.filter((r) => r.selected);
  const visible = store.reviews.filter((r) => filter === 'all' || r.status === filter);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/project-decision-drafts.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load project decisions.');
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        const drafts = parseDrafts(data);
        if (!controller.signal.aborted) {
          setStore((previous) => mergeDrafts(previous, drafts));
          setLibraryError(false);
        }
      })
      .catch(() => { if (!controller.signal.aborted) setLibraryError(true); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(store)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [store]);

  function clearMessage() { setNotice(''); setError(''); }
  function updateReview(id: string, patch: Partial<Review>) {
    setStore((old) => ({ ...old, reviews: old.reviews.map((r) => r.id === id ? { ...r, ...patch } : r) }));
    setConfirmed(false);
  }
  function changeTab(next: Tab) { setTab(next); setSelectedId(''); setNewDraft(false); clearMessage(); }
  async function importFile(file: File | undefined, backup: boolean) {
    if (!file) return;
    clearMessage();
    try {
      const data: unknown = JSON.parse(await file.text());
      if (backup) { setRestore(parseStore(data)); return; }
      const drafts = parseDrafts(data);
      const existing = new Set(store.reviews.map((r) => r.id));
      const added = drafts.filter((d) => !existing.has(d.id)).map(emptyReview);
      setStore((old) => ({ ...old, reviews: [...old.reviews, ...added] }));
      setNotice('Imported ' + added.length + ' new drafts. ' + (drafts.length - added.length) + ' existing IDs were left unchanged.');
      setTab('decisions'); setSelectedId(''); setNewDraft(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not read the file.'); }
  }
  function addDraft(draft: DecisionDraft) {
    if (store.reviews.some((r) => r.id === draft.id)) { setError('That decision ID already exists.'); return; }
    setStore((old) => ({ ...old, reviews: [...old.reviews, emptyReview(draft)] }));
    setNewDraft(false); setSelectedId(draft.id); clearMessage(); setNotice('Decision draft created.');
  }
  function finalize() {
    clearMessage();
    const errors = finalizeErrors(store);
    if (errors.length) { setError(errors.join(' ')); return; }
    if (agenda.some((r) => r.status === 'decided') && !confirmed) {
      setError('Confirm that the school approved the decisions before finalizing.'); return;
    }
    const snapshot = createSnapshot(store, crypto.randomUUID(), new Date().toISOString());
    setStore((old) => ({ ...old, history: [snapshot, ...old.history] }));
    setTab('history'); setSelectedId(''); setConfirmed(false);
    setNotice('Meeting finalized. Download the handoff files below.');
  }
  return <div className="shell">
    <header className="top">
      <div className="brand"><span className="mark" aria-hidden="true">✦</span><div><strong>Maybeck</strong><span>Decision Review</span></div></div>
      <span className="local-pill">Local workspace</span>
    </header>
    <main>
      <div className="intro"><div className="eyebrow">School planning</div><h1>Decision review</h1>
        <p>Prepare a meeting, record school decisions and export a development handoff.</p></div>
      <div className="summary" aria-label="Decision status summary">{statuses.map((status) =>
        <div className={'stat ' + status} key={status}><strong>{store.reviews.filter((r) => r.status === status).length}</strong><span>{statusLabels[status]}</span></div>)}</div>
      <nav className="tabs" aria-label="Review sections">{([
        ['decisions', 'Decision library'], ['agenda', 'Meeting agenda'], ['history', 'Meeting history'], ['tutorial', 'Help & tutorial'],
      ] as [Tab, string][]).map(([id, label]) =>
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => changeTab(id)}>{label}{id === 'agenda' ? ' (' + agenda.length + ')' : ''}</button>)}</nav>
      {storageError && <p className="alert" role="alert">Browser storage is unavailable. Download a backup before leaving.</p>}
      {libraryError && <p className="alert" role="alert">The project decision library could not be loaded. Reload the page or import the project draft file manually.</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {tab === 'tutorial' && <Tutorial step={tutorialStep} setStep={setTutorialStep} navigate={changeTab}/>}
      {error && <p className="alert" role="alert">{error}</p>}
      {restore && <section className="panel">
        <h2>Restore workspace?</h2><p>This replaces the current browser workspace with the selected backup.</p>
        <div className="actions"><button className="primary" onClick={() => {
          setStore(restore); setRestore(null); setSelectedId(''); setTab('decisions'); setConfirmed(false); setNotice('Workspace restored.');
        }}>Replace workspace</button><button onClick={() => setRestore(null)}>Cancel</button></div>
      </section>}
      {tab === 'decisions' && <>
        <div className="toolbar"><div className="actions">
          <button className="primary" onClick={() => { setNewDraft(true); setSelectedId(''); clearMessage(); }}>+ New decision</button>
          <button onClick={() => draftInput.current?.click()}>Import AI drafts</button>
          <a href="/project-decision-drafts.json" download>Project draft file</a>
        </div><label className="filter">Status <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
        </select></label></div>
        {newDraft && <NewDecision onSave={addDraft} onCancel={() => setNewDraft(false)}/>}
        <div className="library">
          <section className="panel list-panel"><h2>Decision library</h2>
            {!visible.length && <p>No decisions match this filter.</p>}
            {visible.map((r) => <div className={'list-card ' + (selectedId === r.id ? 'active' : '')} key={r.id}>
              <button className="card-select" onClick={() => { setSelectedId(r.id); setNewDraft(false); clearMessage(); }}>
                <span className="eyebrow">{r.id} · {r.category}</span><strong>{r.title}</strong>
                <span className={'badge ' + r.status}>{statusLabels[r.status]}</span> <span className="priority">{r.priority} priority</span>
              </button>
              <label className="check"><input type="checkbox" checked={r.selected} onChange={(e) => updateReview(r.id, { selected: e.target.checked })}/> Add to agenda</label>
            </div>)}
          </section>
          {selected ? <ReviewForm key={selected.id} review={selected} update={(patch) => updateReview(selected.id, patch)}/>
            : <section className="panel empty"><h2>Review a decision</h2><p>Select a card to see its context, options and review form.</p></section>}
        </div>
      </>}
      {tab === 'agenda' && <section className="panel">
        <h2>Meeting agenda</h2>
        <div className="fields"><label>Meeting title<input value={store.meeting.title} onChange={(e) => {
          setStore((old) => ({ ...old, meeting: { ...old.meeting, title: e.target.value } })); setConfirmed(false);
        }}/></label><label>Meeting date<input type="date" value={store.meeting.date} onChange={(e) => {
          setStore((old) => ({ ...old, meeting: { ...old.meeting, date: e.target.value } })); setConfirmed(false);
        }}/></label></div>
        {!agenda.length && <p>Add decisions from the library to build the agenda.</p>}
        <div className="agenda-list">{agenda.map((r, index) => <div className="agenda-item" key={r.id}>
          <span className="number">{index + 1}</span><div><strong>{r.id} · {r.title}</strong><p>{statusLabels[r.status]}</p></div>
          <button onClick={() => setSelectedId(selectedId === r.id ? '' : r.id)}>{selectedId === r.id ? 'Close' : 'Review'}</button>
          <button onClick={() => updateReview(r.id, { selected: false })}>Remove</button>
        </div>)}</div>
        {selected && agenda.some((r) => r.id === selected.id) &&
          <ReviewForm key={selected.id} review={selected} update={(patch) => updateReview(selected.id, patch)}/>}
        <label className="check confirm"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}/>
          School staff have approved every item marked Decided.</label>
        <p className="muted">Pending, deferred and needs-information items stay in the summary. Only decided items produce implementation tasks.</p>
        <button className="primary" onClick={finalize}>Finalize meeting</button>
      </section>}
      {tab === 'history' && <section className="panel"><h2>Finalized meetings</h2>
        {!store.history.length && <p>Finalize an agenda to create your first meeting record.</p>}
        {store.history.map((snapshot) => <article className="history-card" key={snapshot.id}>
          <h3>{snapshot.title}</h3><p>{snapshot.date} · {snapshot.reviews.length} decisions</p>
          <ul>{snapshot.reviews.map((r) => <li key={r.id}>{r.id} · {r.title} — {statusLabels[r.status]}</li>)}</ul>
          <div className="actions">
            <button className="primary" onClick={() => download('meeting-decisions.md', decisionMarkdown(snapshot))}>Decisions .md</button>
            <button onClick={() => download('implementation-tasks.md', taskMarkdown(snapshot))}>Tasks .md</button>
            <button onClick={() => download('meeting-backup.json', exportSnapshot(snapshot), 'application/json')}>Meeting backup</button>
          </div>
        </article>)}
      </section>}
      <footer className="footer"><div><strong>Workspace files</strong><p>Drafts stay in this browser. Export a backup to move them to another device.</p></div>
        <div className="actions"><button onClick={() => download('decision-workspace.json', JSON.stringify(store, null, 2), 'application/json')}>Export workspace</button>
          <button onClick={() => backupInput.current?.click()}>Restore backup</button></div></footer>
      <input hidden ref={draftInput} type="file" accept=".json,application/json" onChange={(e) => { void importFile(e.target.files?.[0], false); e.target.value = ''; }}/>
      <input hidden ref={backupInput} type="file" accept=".json,application/json" onChange={(e) => { void importFile(e.target.files?.[0], true); e.target.value = ''; }}/>
    </main>
  </div>;
}

function ReviewForm({ review: r, update }: { review: Review; update: (patch: Partial<Review>) => void }) {
  return <section className="panel review-form">
    <div className="eyebrow">{r.id} · {r.category}</div><h2>{r.title}</h2>
    <p className="question">{r.question}</p><p>{r.context}</p>
    {!!r.options.length && <><h3>Options to discuss</h3><ul>{r.options.map((option, i) => <li key={i}>{option}</li>)}</ul></>}
    <div className="recommendation"><strong>Suggested starting point</strong><p>{r.recommendation || 'No recommendation supplied.'}</p>
      <small>Suggested owner · {r.suggestedOwner || 'Not specified'}</small></div>
    <h3>School review</h3>
    <label>Status<select value={r.status} onChange={(e) => update({ status: e.target.value as Status })}>
      {statuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
    <label>{r.status === 'decided' ? 'Approved outcome' : 'Discussion outcome'}<textarea value={r.outcome}
      onChange={(e) => update({ outcome: e.target.value })} placeholder="Record the school’s choice or open question."/></label>
    <label>Decision owner<input value={r.owner} onChange={(e) => update({ owner: e.target.value })} placeholder="School representative or team"/></label>
    <label>Discussion notes<textarea value={r.notes} onChange={(e) => update({ notes: e.target.value })}/></label>
    <label>Follow-up date<input type="date" value={r.followUp} onChange={(e) => update({ followUp: e.target.value })}/></label>
    <label>Proposed implementation tasks <small>One task per line. Adjust these to match the approved outcome.</small>
      <textarea value={r.tasks.join('\n')} onChange={(e) => update({ tasks: e.target.value.split('\n') })}/></label>
    <label className="check"><input type="checkbox" checked={r.selected} onChange={(e) => update({ selected: e.target.checked })}/> Include in meeting agenda</label>
    <p className="muted">Changes are saved in this browser as you edit.</p>
  </section>;
}

function NewDecision({ onSave, onCancel }: { onSave: (draft: DecisionDraft) => void; onCancel: () => void }) {
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('Program');
  const [priority, setPriority] = useState<Priority>('medium');
  const [context, setContext] = useState('');
  const [options, setOptions] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [owner, setOwner] = useState('');
  const [tasks, setTasks] = useState('');
  const lines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean);
  function submit(e: FormEvent) {
    e.preventDefault();
    onSave({ id: id.trim(), title: title.trim(), question: question.trim(), category: category.trim(), priority,
      context, options: lines(options), recommendation, suggestedOwner: owner, tasks: lines(tasks) });
  }
  return <form className="panel review-form" onSubmit={submit}><h2>New decision draft</h2>
    <div className="fields"><label>ID<input required pattern="[A-Za-z0-9_-]+" value={id} onChange={(e) => setId(e.target.value)} placeholder="P07"/></label>
      <label>Title<input required value={title} onChange={(e) => setTitle(e.target.value)}/></label></div>
    <label>Question<input required value={question} onChange={(e) => setQuestion(e.target.value)}/></label>
    <div className="fields"><label>Category<input required value={category} onChange={(e) => setCategory(e.target.value)}/></label>
      <label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
        <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label></div>
    <label>Why it matters<textarea value={context} onChange={(e) => setContext(e.target.value)}/></label>
    <label>Options, one per line<textarea value={options} onChange={(e) => setOptions(e.target.value)}/></label>
    <label>Recommendation<input value={recommendation} onChange={(e) => setRecommendation(e.target.value)}/></label>
    <label>Suggested owner<input value={owner} onChange={(e) => setOwner(e.target.value)}/></label>
    <label>Proposed tasks, one per line<textarea value={tasks} onChange={(e) => setTasks(e.target.value)}/></label>
    <div className="actions"><button className="primary">Create draft</button><button type="button" onClick={onCancel}>Cancel</button></div>
  </form>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
