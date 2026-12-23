import { StrictMode, useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createSnapshot, decisionMarkdown, emptyReview, finalizeErrors, mergeDrafts, parseDrafts, parseStore,
  statusLabels, taskMarkdown, type DecisionDraft, type Priority, type Review, type Snapshot, type Status, type Store,
} from './model';
import './style.css';
import { Tutorial } from './Tutorial';
import { previousBrowserWorkspace, useWorkspace } from './useWorkspace';
import { FirebaseAuthProvider, useFirebaseAuth } from './firebaseAuth';

type Tab = 'decisions' | 'agenda' | 'history' | 'tutorial';
const statuses = Object.keys(statusLabels) as Status[];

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
  const { isLoaded, isSignedIn, user, error: authError, signInWithGoogle, signOutUser } = useFirebaseAuth();
  const { store, setStore, mode, dirty, busy, message: sharedMessage, storageError, save, reload } = useWorkspace();
  const [authLoadTimedOut, setAuthLoadTimedOut] = useState(false);
  const [authActionError, setAuthActionError] = useState('');
  const [tab, setTab] = useState<Tab>('decisions');
  const [tutorialStep, setTutorialStep] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmReload, setConfirmReload] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [newDraft, setNewDraft] = useState(false);
  const [restore, setRestore] = useState<Store | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const draftInput = useRef<HTMLInputElement>(null);
  const backupInput = useRef<HTMLInputElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const agenda = store.reviews.filter((r) => r.selected);
  const categories = [...new Set(store.reviews.map((r) => r.category))].sort();
  const visible = store.reviews.filter((r) =>
    (filter === 'all' || r.status === filter) &&
    (categoryFilter === 'all' || r.category === categoryFilter) &&
    [r.id, r.title, r.question, r.category].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const selected = store.reviews.find((r) => r.id === selectedId) ??
    (tab === 'decisions' && !newDraft ? visible[0] : undefined);

  useEffect(() => {
    if (isLoaded) {
      setAuthLoadTimedOut(false);
      return;
    }
    const timeout = window.setTimeout(() => setAuthLoadTimedOut(true), 8000);
    return () => window.clearTimeout(timeout);
  }, [isLoaded]);

  useEffect(() => {
    if (!isSignedIn || mode === 'loading' || mode === 'denied' || mode === 'unavailable') return;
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
  }, [isSignedIn, mode, setStore]);

  function clearMessage() { setNotice(''); setError(''); }
  function updateReview(id: string, patch: Partial<Review>) {
    setStore((old) => ({ ...old, reviews: old.reviews.map((r) => r.id === id ? { ...r, ...patch } : r) }));
    setConfirmed(false);
  }
  function changeTab(next: Tab) { setTab(next); setSelectedId(''); setNewDraft(false); clearMessage(); }
  function showDecision(id: string) {
    setSelectedId(id); setNewDraft(false); clearMessage();
    if (window.matchMedia('(max-width: 800px)').matches) {
      window.requestAnimationFrame(() => {
        detailRef.current?.focus({ preventScroll: true });
        detailRef.current?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    }
  }
  function filterStatus(status: string) {
    setFilter(status); setCategoryFilter('all'); setSearch(''); changeTab('decisions');
  }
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
    setFilter('all'); setCategoryFilter('all'); setSearch('');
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
  async function handleSignIn() {
    setAuthActionError('');
    try { await signInWithGoogle(); }
    catch (signInError) {
      setAuthActionError(signInError instanceof Error ? signInError.message : 'Google sign-in failed.');
    }
  }
  async function handleSignOut() {
    setAuthActionError('');
    try { await signOutUser(); }
    catch (signOutError) {
      setAuthActionError(signOutError instanceof Error ? signOutError.message : 'Sign out failed.');
    }
  }

  return (
    <div className="shell">
      <header className="top">
        <div className="brand"><span className="mark" aria-hidden="true">✦</span><div><strong>Maybeck</strong><span>Decision Review</span></div></div>
        <div className="actions">
          {isSignedIn && <>
            {mode !== 'loading' && mode !== 'denied' && mode !== 'unavailable' &&
              <span className="local-pill">{mode === 'local' ? 'Browser workspace' : 'Shared workspace'}</span>}
            <span>{user?.displayName || user?.email || 'Signed in'}</span>
            <button onClick={() => void handleSignOut()}>Sign out</button>
          </>}
          {isLoaded && !isSignedIn && !authError &&
            <button onClick={() => void handleSignIn()}>Continue with Google</button>}
        </div>
        {authActionError && <p className="alert" role="alert">{authActionError}</p>}
      </header>

      {(!isLoaded || authError) && !isSignedIn && <main>
        <section className="panel" role={authError || authLoadTimedOut ? 'alert' : 'status'}>
          <div className="eyebrow">School planning</div>
          <h1>{authError || authLoadTimedOut ? 'Sign-in unavailable' : 'Sign in to Decision Review'}</h1>
          <p>{authError
            ? `${authError} Check the Firebase web app configuration.`
            : authLoadTimedOut
              ? 'Firebase sign-in did not initialize. Check the VITE_FIREBASE_* settings.'
            : 'Loading secure sign-in…'}</p>
        </section>
      </main>}

      {isLoaded && !authError && !isSignedIn &&
        <main>
          <section className="panel">
            <div className="eyebrow">School planning</div>
            <h1>Sign in to Decision Review</h1>
            <p>Continue with Google. Only verified @maybeckhs.org accounts can access the shared workspace.</p>
            <div className="actions">
              <button className="primary" onClick={() => void handleSignIn()}>Continue with Google</button>
            </div>
          </section>
        </main>
      }

      {isSignedIn && (
        !isLoaded || mode === 'loading' ? (
          <main><h1>Decision review</h1><p role="status">Loading the shared workspace…</p></main>
        ) : mode === 'denied' ? (
          <main><section className="panel" role="alert">
            <div className="eyebrow">School planning</div>
            <h1>Access denied</h1>
            <p>{sharedMessage || 'Only signed-in users with a verified @maybeckhs.org email can access this workspace.'}</p>
          </section></main>
        ) : mode === 'unavailable' ? (
          <main><section className="panel" role="alert">
            <div className="eyebrow">School planning</div>
            <h1>Workspace unavailable</h1>
            <p>{sharedMessage || 'Could not verify access to the shared workspace.'}</p>
            <button onClick={() => void reload()} disabled={busy}>Try again</button>
          </section></main>
        ) : (
          <main>
            <div className="intro workspace-intro"><div><div className="eyebrow">School planning</div><h1>Decision review</h1>
              <p>Review questions, prepare a meeting and share the approved handoff.</p></div>
              <button className="help-link" aria-current={tab === 'tutorial' ? 'page' : undefined} onClick={() => changeTab('tutorial')}>Help & tutorial</button>
            </div>
            <nav className="workflow-nav" aria-label="Meeting workflow">{([
              ['decisions', 'Review decisions', 'Explore and record outcomes'],
              ['agenda', 'Meeting agenda', agenda.length + ' items selected'],
              ['history', 'Handoff & history', 'Download finalized records'],
            ] as [Tab, string, string][]).map(([id, label, description], index) =>
              <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => changeTab(id)}>
                <span className="step-number">{index + 1}</span><span><strong>{label}</strong><small>{description}</small></span>
              </button>)}</nav>
            <section className="shared-bar" aria-label="Workspace saving">
              <div><strong>{mode === 'local' ? 'Shared storage unavailable' : mode === 'conflict' ? 'Newer shared version available' : busy ? 'Syncing workspace…' : dirty ? 'Changes will save automatically' : 'Shared workspace is up to date'}</strong>
                <p className="muted">{mode === 'local' ? 'Changes are saved in this browser only.' : mode === 'conflict'
                  ? 'Your draft is preserved. Export it before loading the latest version.'
                  : 'Changes save automatically. New versions load while this page is open and you are not editing.'}</p></div>
              {mode !== 'local' && <div className="actions">
                <button className="primary" disabled={!dirty || busy || mode === 'conflict'} onClick={() => void save()}>Save now</button>
                <button disabled={busy} onClick={() => dirty ? setConfirmReload(true) : void reload()}>Load latest</button>
                {previousBrowserWorkspace() && <button onClick={() => setRestore(previousBrowserWorkspace())}>Review earlier browser workspace</button>}
              </div>}
              {confirmReload && <div className="actions"><p>Loading the latest version replaces your unsaved draft. Export it first if needed.</p>
                <button onClick={() => { setConfirmReload(false); void reload(); }}>Load latest version</button>
                <button onClick={() => setConfirmReload(false)}>Cancel</button></div>}
              {sharedMessage && <p role="status">{sharedMessage}</p>}
            </section>
            {storageError && <p className="alert" role="alert">Browser storage is unavailable. Download a backup before leaving.</p>}
            {libraryError && <p className="alert" role="alert">The project decision library could not be loaded. Reload the page or import the project draft file manually.</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
            {tab === 'tutorial' && <Tutorial step={tutorialStep} setStep={setTutorialStep} navigate={changeTab}/>}
            {error && <p className="alert" role="alert">{error}</p>}
            {restore && <section className="panel">
              <h2>Restore workspace?</h2><p>This replaces the current working copy with the selected backup. {mode !== 'local' && 'Saving it will replace the shared workspace for everyone.'}</p>
              <div className="actions"><button className="primary" onClick={() => {
                setStore(restore); setRestore(null); setSelectedId(''); setTab('decisions'); setConfirmed(false); setNotice('Workspace restored.');
              }}>Replace workspace</button><button onClick={() => setRestore(null)}>Cancel</button></div>
            </section>}
            {tab === 'decisions' && <>
              <div className="section-heading"><div><div className="eyebrow">Step 1</div><h2>Decision library</h2>
                <p className="muted">Select a question to review it, or add it to the meeting agenda.</p></div></div>
              <div className="summary" aria-label="Filter by decision status">{statuses.map((status) =>
                <button className={'stat ' + status + (filter === status ? ' stat-selected' : '')} key={status}
                  aria-pressed={filter === status} onClick={() => filterStatus(filter === status ? 'all' : status)}>
                  <strong>{store.reviews.filter((r) => r.status === status).length}</strong><span>{statusLabels[status]}</span>
                </button>)}</div>
              <div className="toolbar"><div className="actions">
                <button className="primary" onClick={() => { setNewDraft(true); setSelectedId(''); clearMessage(); }}>+ New decision</button>
                <button onClick={() => draftInput.current?.click()}>Import AI drafts</button>
                <a href="/project-decision-drafts.json" download>Project draft file</a>
              </div></div>
              {newDraft && <NewDecision onSave={addDraft} onCancel={() => setNewDraft(false)}/>}
              <div className="library">
                <section className="panel list-panel">
                  <div className="list-heading"><h3>Browse questions</h3><span>{visible.length} of {store.reviews.length}</span></div>
                  <div className="list-filters">
                    <label>Search<input type="search" placeholder="Title, ID or question" value={search}
                      onChange={(e) => { setSearch(e.target.value); setSelectedId(''); }}/></label>
                    <label>Status<select value={filter} onChange={(e) => { setFilter(e.target.value); setSelectedId(''); }}>
                      <option value="all">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
                    </select></label>
                    <label>Topic<select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setSelectedId(''); }}>
                      <option value="all">All topics</option>{categories.map((category) => <option key={category}>{category}</option>)}
                    </select></label>
                  </div>
                  <div className="decision-list">
                  {!visible.length && <p className="muted">No decisions match these filters.</p>}
                  {visible.map((r) => <div className={'list-card ' + (selected?.id === r.id && tab === 'decisions' ? 'active' : '')} key={r.id}>
                    <button className="card-select" aria-pressed={selected?.id === r.id && tab === 'decisions'} onClick={() => showDecision(r.id)}>
                      <span className="eyebrow">{r.id} · {r.category}</span><strong>{r.title}</strong>
                      <span className={'badge ' + r.status}>{statusLabels[r.status]}</span> <span className="priority">{r.priority} priority</span>
                    </button>
                    <label className="check"><input type="checkbox" checked={r.selected} onChange={(e) => updateReview(r.id, { selected: e.target.checked })}/> Add to agenda</label>
                  </div>)}
                  </div>
                </section>
                <div className="detail-pane" ref={detailRef} tabIndex={-1}>
                  {selected ? <ReviewForm key={selected.id} review={selected} update={(patch) => updateReview(selected.id, patch)}/>
                    : <section className="panel empty"><h2>Review a decision</h2><p>Select a card to see its context, options and review form.</p></section>}
                </div>
              </div>
            </>}
            {tab === 'agenda' && <section className="agenda-workspace">
              <div className="section-heading"><div className="eyebrow">Step 2</div><h2>Meeting agenda</h2>
                <p className="muted">Set the meeting details, review selected questions and finalize the record.</p></div>
              <div className="panel meeting-details"><h3>Meeting details</h3>
              <div className="fields"><label>Meeting title<input value={store.meeting.title} onChange={(e) => {
                setStore((old) => ({ ...old, meeting: { ...old.meeting, title: e.target.value } })); setConfirmed(false);
              }}/></label><label>Meeting date<input type="date" value={store.meeting.date} onChange={(e) => {
                setStore((old) => ({ ...old, meeting: { ...old.meeting, date: e.target.value } })); setConfirmed(false);
              }}/></label></div></div>
              <div className="agenda-columns"><div className="panel agenda-content">
              <div className="list-heading"><h3>Questions for discussion</h3><span>{agenda.length} selected</span></div>
              {!agenda.length && <div className="empty"><p>Add decisions from the library to build the agenda.</p>
                <button onClick={() => changeTab('decisions')}>Browse decisions</button></div>}
              <div className="agenda-list">{agenda.map((r, index) => <div className="agenda-item" key={r.id}>
                <span className="number">{index + 1}</span><div><strong>{r.id} · {r.title}</strong><p>{statusLabels[r.status]}</p></div>
                <button onClick={() => setSelectedId(selectedId === r.id ? '' : r.id)}>{selectedId === r.id ? 'Close' : 'Review'}</button>
                <button onClick={() => updateReview(r.id, { selected: false })}>Remove</button>
              </div>)}</div>
              {selected && agenda.some((r) => r.id === selected.id) &&
                <ReviewForm key={selected.id} review={selected} update={(patch) => updateReview(selected.id, patch)}/>}
              <button onClick={() => changeTab('decisions')}>Add more questions</button>
              </div><aside className="panel finalize-panel">
              <div className="eyebrow">Meeting handoff</div><h3>Finalize meeting</h3>
              <p className="muted">{agenda.filter((r) => r.status === 'decided').length} decided · {agenda.filter((r) => r.status !== 'decided').length} unresolved</p>
              <label className="check confirm"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}/>
                School staff have approved every item marked Decided.</label>
              <p className="muted">Pending, deferred and needs-information items stay in the summary. Only decided items produce implementation tasks.</p>
              <button className="primary" onClick={finalize}>Finalize meeting</button>
              </aside></div>
            </section>}
            {tab === 'history' && <section className="history-workspace">
              <div className="section-heading"><div className="eyebrow">Step 3</div><h2>Handoff & history</h2>
                <p className="muted">Download the decisions and implementation tasks from finalized meetings.</p></div>
              {!store.history.length && <div className="panel empty"><p>Finalize an agenda to create your first meeting record.</p>
                <button className="primary" onClick={() => changeTab('agenda')}>Open meeting agenda</button></div>}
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
            <footer className="footer"><div><strong>Workspace files</strong><p>Export a backup to keep a copy of the current workspace.</p></div>
              <div className="actions"><button onClick={() => download('decision-workspace.json', JSON.stringify(store, null, 2), 'application/json')}>Export workspace</button>
                <button onClick={() => backupInput.current?.click()}>Restore backup</button></div></footer>
            <input hidden ref={draftInput} type="file" accept=".json,application/json" onChange={(e) => { void importFile(e.target.files?.[0], false); e.target.value = ''; }}/>
            <input hidden ref={backupInput} type="file" accept=".json,application/json" onChange={(e) => { void importFile(e.target.files?.[0], true); e.target.value = ''; }}/>
          </main>
        )
      )}
    </div>
  );
}

function ReviewForm({ review: r, update }: { review: Review; update: (patch: Partial<Review>) => void }) {
  return <section className="panel review-form">
    <div className="review-heading"><div className="eyebrow">{r.id} · {r.category}</div><h2>{r.title}</h2>
      <span className={'badge ' + r.status}>{statusLabels[r.status]}</span></div>
    <div className="question-context"><p className="question">{r.question}</p><p className="muted">{r.context}</p></div>
    {!!r.options.length && <div className="review-options"><h3>Options to discuss</h3><ul>{r.options.map((option, i) => <li key={i}>{option}</li>)}</ul></div>}
    <div className="recommendation"><strong>Suggested starting point</strong><p>{r.recommendation || 'No recommendation supplied.'}</p>
      <small>Suggested owner · {r.suggestedOwner || 'Not specified'}</small></div>
    <div className="review-fields"><h3>Record the school’s decision</h3>
    <label>Status<select value={r.status} onChange={(e) => update({ status: e.target.value as Status })}>
      {statuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
    <label>{r.status === 'decided' ? 'Approved outcome' : 'Discussion outcome'}<textarea value={r.outcome}
      onChange={(e) => update({ outcome: e.target.value })} placeholder="Record the school’s choice or open question."/></label>
    <label>Decision owner<input value={r.owner} onChange={(e) => update({ owner: e.target.value })} placeholder="School representative or team"/></label>
    <label>Discussion notes<textarea value={r.notes} onChange={(e) => update({ notes: e.target.value })}/></label>
    <label>Follow-up date<input type="date" value={r.followUp} onChange={(e) => update({ followUp: e.target.value })}/></label>
    <details className="task-details"><summary>Implementation tasks</summary>
      <label>Proposed tasks <small>One task per line. Adjust these to match the approved outcome.</small>
        <textarea value={r.tasks.join('\n')} onChange={(e) => update({ tasks: e.target.value.split('\n') })}/></label>
    </details>
    <label className="check"><input type="checkbox" checked={r.selected} onChange={(e) => update({ selected: e.target.checked })}/> Include in meeting agenda</label>
    <p className="muted">Edits save automatically to the shared workspace. In browser-only mode, they stay on this device.</p>
    </div>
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FirebaseAuthProvider>
      <App />
    </FirebaseAuthProvider>
  </StrictMode>
);
