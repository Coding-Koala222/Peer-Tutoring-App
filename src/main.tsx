import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Avatar } from './components/Avatar';
import { Icon, type IconName } from './components/Icon';
import { StudyIllustration } from './components/StudyIllustration';
import type { Workspace } from './data/workspace';
import { workspaceRequest } from './data/api';
import { ScheduleWorkspace } from './components/ScheduleWorkspace';
import { ReminderBanner } from './components/ReminderBanner';
import { AvailabilityEditor } from './components/AvailabilityEditor';
import { MatchingWorkspace } from './components/MatchingWorkspace';
import { ProgramReviewPreview } from './components/ProgramReviewPreview';
import type { ReviewRecord } from './modules/program-review/demo';
import { formatAvailability } from './modules/availability/format';
import { addDays, programDate } from './modules/availability/calendar';
import { openRequests, type MatchContext } from './modules/matching/engine';
import { roleLabels, selectRole, type Person, type Role } from './modules/participants/types';
import { programSettings } from './modules/program/settings';
import type { Partnership } from './modules/matching/types';
import type { TutoringSession } from './modules/scheduling/types';
import './styles.css';
import './theme.css';

type Page = 'overview' | 'participants' | 'matching' | 'availability' | 'partnerships' | 'schedule' | 'review' | 'settings';
const navigation: { id: Page; label: string; icon: IconName }[] = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'participants', label: 'Participants', icon: 'users' },
  { id: 'matching', label: 'Matching', icon: 'match' },
  { id: 'availability', label: 'Availability', icon: 'clock' },
  { id: 'partnerships', label: 'Partnerships', icon: 'link' },
  { id: 'schedule', label: 'Schedule', icon: 'calendar' },
  { id: 'review', label: 'Program preview', icon: 'book' },
  { id: 'settings', label: 'Program settings', icon: 'settings' },
];
const dateFormat = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: programSettings.timeZone }).format(date);
const sessionTime = (session: TutoringSession) => {
  const start = new Date(session.startsAt);
  const end = new Date(start.getTime() + session.durationMinutes * 60000);
  return `${dateFormat(start, { hour: 'numeric', minute: '2-digit' })} – ${dateFormat(end, { hour: 'numeric', minute: '2-digit' })}`;
};
function App({ initial }: { initial: Workspace }) {
  const [workspace, setWorkspace] = useState(initial);
  const [reviewRecords, setReviewRecords] = useState<ReviewRecord[]>([]);
  const { people, partnerships, sessions } = workspace;
  const findPerson = (id: string) => people.find((p) => p.id === id)!;
  const getPartnership = (id: string) => partnerships.find((entry) => entry.id === id)!;
  const [personId, setPersonId] = useState('maya');
  const person = findPerson(personId);
  const [role, setRole] = useState<Role>('project-manager');
  const [page, setPage] = useState<Page>('overview');
  const [filter, setFilter] = useState<'all' | 'unmatched'>('all');
  const [search, setSearch] = useState('');
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [availabilityPersonId, setAvailabilityPersonId] = useState('maya');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetError, setResetError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navigationPending = useRef(false);
  const isManager = role === 'project-manager';
  const visibleNav = navigation.filter((item) => isManager || ['overview', 'availability', 'partnerships', 'schedule', 'review'].includes(item.id));
  const myPartnerships = partnerships.filter((p) => p.status === 'active' &&
    (isManager || (role === 'tutor' ? p.tutorId === person.id : p.tuteeId === person.id)));
  const mySessions = sessions.filter((s) => s.status !== 'cancelled' && Date.parse(s.startsAt) >= Date.now() &&
    myPartnerships.some((p) => p.id === s.partnershipId)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const requests = openRequests(people, partnerships);
  const unmatched = people.filter((p) => requests.some((r) => r.tuteeId === p.id));
  const matchContext: MatchContext = {
    people, partnerships, sessions, timeZone: programSettings.timeZone,
    durationMinutes: programSettings.sessionDurationMinutes, days: 14,
    startDate: addDays(programDate(new Date(), programSettings.timeZone), 1),
  };
  const pageLabel = navigation.find((item) => item.id === page)!.label;

  useEffect(() => {
    if (selectedPerson && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [selectedPerson]);
  useEffect(() => {
    if (navigationPending.current) {
      mainRef.current?.focus();
      navigationPending.current = false;
    }
  }, [page, role, personId, menuOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    const frame = window.requestAnimationFrame(() => {
      sidebarRef.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
    });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('keydown', closeOnEscape); };
  }, [menuOpen]);
  useEffect(() => {
    const refresh = () => { void workspaceRequest().then(setWorkspace).catch(() => {}); };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  async function mutate(path: string, method: string, body?: unknown) {
    const updated = await workspaceRequest(path, method, body);
    setWorkspace(updated);
  }

  function navigate(destination: Page, listFilter: 'all' | 'unmatched' = 'all') {
    if (destination !== page || menuOpen) navigationPending.current = true;
    setPage(destination);
    setFilter(listFilter);
    setSearch('');
    setMenuOpen(false);
  }
  function changePerson(id: string) {
    navigationPending.current = true;
    const next = findPerson(id);
    setPersonId(id);
    setAvailabilityPersonId(id);
    setRole(selectRole(next, role));
    navigate('overview');
  }
  function changeRole(next: Role) {
    if (next !== role) navigationPending.current = true;
    setRole(next);
    setAvailabilityPersonId(personId);
    navigate('overview');
  }
  function personButton(id: string) {
    const entry = findPerson(id);
    return <button className="person-button" onClick={() => setSelectedPerson(entry)}>
      <Avatar person={entry}/><span>{entry.name}</span>
    </button>;
  }
  function partnershipTable(items: Partnership[]) {
    if (!items.length) return <Empty text="No partnerships to show yet."/>;
    return <div className="table-scroll"><table>
      <thead><tr><th>Tutor</th><th>Tutee</th><th>Subject</th><th>Status</th></tr></thead>
      <tbody>{items.map((p) => <tr key={p.id}>
        <td>{personButton(p.tutorId)}</td><td>{personButton(p.tuteeId)}</td>
        <td>{p.subject}</td><td><span className="badge active">Active</span></td>
      </tr>)}</tbody>
    </table></div>;
  }
  const stats: { icon: IconName; label: string; value: number; note: string; color: string }[] = isManager ? [
    { icon: 'users', label: 'Participants', value: people.length, note: 'In the program', color: 'blue' },
    { icon: 'link', label: 'Active partnerships', value: myPartnerships.length, note: 'Current pairings', color: 'teal' },
    { icon: 'match', label: 'Awaiting a match', value: unmatched.length, note: 'Tutees to review', color: 'amber' },
    { icon: 'calendar', label: 'Upcoming sessions', value: mySessions.length, note: 'Scheduled sessions', color: 'purple' },
  ] : [
    { icon: 'link', label: role === 'tutor' ? 'My tutees' : 'My tutor', value: myPartnerships.length, note: 'Active partnerships', color: 'teal' },
    { icon: 'calendar', label: 'Upcoming sessions', value: mySessions.length, note: 'Scheduled sessions', color: 'purple' },
  ];

  function sessionList(items: TutoringSession[], compact = false) {
    if (!items.length) return <Empty text="No upcoming sessions yet."/>;
    return <div className={compact ? 'session-list' : 'session-list full-list'}>{items.map((s) => {
      const p = getPartnership(s.partnershipId);
      const start = new Date(s.startsAt);
      return <div className="session-item" key={s.id}>
        <div className="date-tile"><span>{dateFormat(start, { month: 'short' })}</span><strong>{dateFormat(start, { day: 'numeric' })}</strong></div>
        <div className="session-info"><strong>{p.subject}</strong>
          <span>{isManager ? `${findPerson(p.tutorId).name} · ${findPerson(p.tuteeId).name}` : findPerson(role === 'tutor' ? p.tuteeId : p.tutorId).name}</span>
          <small><Icon name="clock" size={14}/>{sessionTime(s)}</small>
        </div>
      </div>;
    })}</div>;
  }
  return <div className="app-shell">
    <a className="skip-link" href="#workspace-content">Skip to workspace content</a>
    <aside ref={sidebarRef} id="workspace-navigation" className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Icon name="book" size={27}/></div>
        <div><strong>Maybeck</strong><span>Peer Tutoring</span></div>
        <button className="sidebar-close" aria-label="Close navigation" onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus(); }}>×</button>
      </div>
      <div className="nav-label">Workspace</div>
      <nav aria-label="Workspace navigation">{visibleNav.map((item) =>
        <button key={item.id} className={page === item.id ? 'nav-item selected' : 'nav-item'}
          aria-current={page === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}>
          <Icon name={item.icon}/><span>{item.label}</span>
        </button>)}</nav>
      <div className="sidebar-bottom">
        <div className="nav-label">View as</div>
        <div className="role-options">{person.roles.map((r) =>
          <button key={r} onClick={() => changeRole(r)} className={role === r ? 'role-option current' : 'role-option'} aria-pressed={role === r}>
            <span className="role-dot"/>{roleLabels[r]}
          </button>)}</div>
        <div className="sidebar-footer"><span className="status-dot"/> Fictional workspace</div>
      </div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus(); }}/>}
    <div className="main-area">
      <header className="topbar">
        <div className="breadcrumb"><button ref={menuButtonRef} className="menu-toggle" aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="workspace-navigation" onClick={() => setMenuOpen(true)}><Icon name="menu"/></button>
          <span>Workspace</span><span className="crumb-divider">/</span><strong>{pageLabel}</strong></div>
        <div className="profile-control"><span className="demo-pill"><span className="status-dot"/>Demo mode</span>
          <div className="profile-select"><Avatar person={person}/>
            <select aria-label="Select fictional participant" value={personId} onChange={(e) => changePerson(e.target.value)}>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select><Icon name="chevron" size={16}/>
          </div>
        </div>
      </header>
      <main id="workspace-content" ref={mainRef} tabIndex={-1} className="content">
        <ReminderBanner key={personId} workspace={workspace} personId={personId}/>
        {page === 'overview' && <>
          <div className="page-heading overview-heading">
            <div><div className="eyebrow">{roleLabels[role]} workspace</div>
              <h1>{isManager ? 'Program overview' : role === 'tutor' ? 'Tutor overview' : 'Tutee overview'}</h1>
              <p>{isManager ? 'Monitor partnerships, matching needs, and upcoming sessions.' : `Welcome, ${person.name.split(' ')[0]}. Here’s your tutoring activity at a glance.`}</p></div>
            <div className="hero-decoration"><StudyIllustration/>
              <div className="today"><Icon name="calendar" size={17}/>{dateFormat(new Date(), { weekday: 'short', month: 'short', day: 'numeric' })}</div>
            </div>
          </div>
          <section className="stats-grid" aria-label="Overview statistics">{stats.map((stat) =>
            <div className="stat-card" key={stat.label}>
              <div className={`stat-icon ${stat.color}`}><Icon name={stat.icon} size={22}/></div>
              <div className="stat-value">{stat.value}</div><strong>{stat.label}</strong><small>{stat.note}</small>
            </div>)}</section>
          <div className={isManager ? 'overview-grid' : 'overview-grid personal-grid'}>
            {isManager && <section className="panel">
              <div className="panel-heading"><div><h2>Matching queue</h2><p>Tutees waiting for a partnership</p></div>
                <button className="text-link" onClick={() => navigate('matching')}>Review matches <Icon name="arrow" size={16}/></button>
              </div>
              {unmatched.length ? <div className="table-scroll"><table className="queue-table">
                <thead><tr><th>Participant</th><th>Subject</th><th>Status</th></tr></thead>
                <tbody>{unmatched.map((p) => <tr key={p.id}>
                  <td>{personButton(p.id)}</td><td>{requests.filter((r) => r.tuteeId === p.id).map((r) => r.subject).join(', ')}</td><td><span className="badge waiting">Needs match</span></td>
                </tr>)}</tbody>
              </table></div> : <Empty text="All tutees have a partnership."/>}
            </section>}
            <section className="panel">
              <div className="panel-heading"><div><h2>Upcoming sessions</h2><p>Next on the calendar</p></div>
                <button className="text-link" onClick={() => navigate('schedule')}>View all <Icon name="arrow" size={16}/></button>
              </div>
              {sessionList(mySessions.slice(0, 3), true)}
            </section>
          </div>
          <section className="panel partnerships-panel">
            <div className="panel-heading"><div><h2>{isManager ? 'Active partnerships' : 'My partnerships'}</h2><p>Current tutor and tutee pairings</p></div>
              <button className="text-link" onClick={() => navigate('partnerships')}>View all <Icon name="arrow" size={16}/></button>
            </div>
            {partnershipTable(myPartnerships)}
          </section>
        </>}
        {page === 'participants' && <>
          <PageHeading eyebrow="Project Manager workspace" title="Participants" description="Browse fictional participant profiles and their program roles."/>
          <section className="panel"><div className="directory-tools">
            <div className="filter-buttons"><button className={filter === 'all' ? 'filter active-filter' : 'filter'} onClick={() => setFilter('all')}>All participants</button>
              <button className={filter === 'unmatched' ? 'filter active-filter' : 'filter'} onClick={() => setFilter('unmatched')}>Awaiting a match</button></div>
            <label className="search-box"><Icon name="search" size={18}/><input placeholder="Search participants" value={search} onChange={(e) => setSearch(e.target.value)}/></label>
          </div>
          <div className="table-scroll"><table><thead><tr><th>Participant</th><th>Roles</th><th>Subjects</th><th>Availability</th></tr></thead>
            <tbody>{(filter === 'all' ? people : unmatched).filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).map((p) =>
              <tr key={p.id}><td>{personButton(p.id)}</td><td>{p.roles.map((r) => roleLabels[r]).join(', ')}</td>
                <td>{[...new Set([...p.offers, ...p.needs])].join(', ') || '—'}</td><td>{formatAvailability(p.availability)}</td></tr>)}</tbody>
          </table></div>
          {!(filter === 'all' ? people : unmatched).some((p) => p.name.toLowerCase().includes(search.toLowerCase())) && <Empty text="No participants match your search."/>}
          </section>
        </>}
        {page === 'matching' && isManager && <>
          <PageHeading eyebrow="Project Manager workspace" title="Matching" description="Explore compatible tutors and approve partnerships."/>
          <MatchingWorkspace context={matchContext} onApprove={(partnership) =>
            mutate('/partnerships', 'POST', {
              request: { tuteeId: partnership.tuteeId, subject: partnership.subject }, tutorId: partnership.tutorId,
            })}/>
        </>}
        {page === 'availability' && <>
          <PageHeading eyebrow={roleLabels[role] + ' workspace'} title="Availability" description={`Manage weekly windows and date exceptions in ${programSettings.timeZone}.`}/>
          {isManager && <label className="field-label availability-picker">Participant
            <select value={availabilityPersonId} onChange={(e) => setAvailabilityPersonId(e.target.value)}>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>}
          <AvailabilityEditor key={isManager ? availabilityPersonId : personId}
            person={findPerson(isManager ? availabilityPersonId : personId)}
            onSave={async (value) => {
              const id = isManager ? availabilityPersonId : personId;
              await mutate(`/people/${id}/availability`, 'PATCH', value);
            }}/>
        </>}
        {page === 'partnerships' && <>
          <PageHeading eyebrow={roleLabels[role] + ' workspace'} title="Partnerships" description="Review current tutor and tutee pairings."/>
          <section className="panel">{partnershipTable(myPartnerships)}</section>
        </>}
        {page === 'schedule' && <>
          <PageHeading eyebrow={roleLabels[role] + ' workspace'} title="Schedule" description="Coordinate sessions and review change requests."/>
          <ScheduleWorkspace workspace={workspace} role={role} personId={personId} mutate={mutate}/>
        </>}
        {page === 'review' && <>
          <PageHeading eyebrow={roleLabels[role] + ' workspace'} title="Program preview" description="Explore optional Phase 6 workflows using fictional examples."/>
          <ProgramReviewPreview key={`${personId}:${role}`} workspace={workspace} personId={personId} role={role}
            records={reviewRecords} onReset={() => setReviewRecords([])} onChange={(record) => setReviewRecords((previous) =>
              [...previous.filter((entry) => entry.partnershipId !== record.partnershipId), record])}/>
        </>}
        {page === 'settings' && <>
          <PageHeading eyebrow="Project Manager workspace" title="Program settings" description="Current configuration for the tutoring program."/>
          <section className="panel settings-panel"><dl>
            <div><dt>Program name</dt><dd>{programSettings.name}</dd></div>
            <div><dt>Time zone</dt><dd>{programSettings.timeZone}</dd></div>
            <div><dt>Default session duration</dt><dd>{programSettings.sessionDurationMinutes} minutes</dd></div>
          </dl><p className="muted">Program settings are read-only in this prototype.</p>
            {workspace.demoResetAvailable && <div className="reset-demo"><h2>Demo data</h2>
              <p className="muted">Restore the local demo database. Changes to fictional profiles, partnerships and sessions will be removed for everyone using this database.</p>
              {resetError && <p role="alert" className="form-error">{resetError}</p>}
              {confirmReset ? <div className="editor-actions">
                <button className="primary-button" onClick={async () => {
                  try { await mutate('/demo/reset', 'POST', {}); setConfirmReset(false); setResetError(''); }
                  catch (error) { setResetError(error instanceof Error ? error.message : 'Reset failed.'); }
                }}>Confirm reset</button>
                <button className="quiet-button" onClick={() => setConfirmReset(false)}>Cancel</button>
              </div> : <button className="small-button" onClick={() => setConfirmReset(true)}>Reset demo data</button>}
            </div>}
          </section>
        </>}
        <footer className="content-footer">Maybeck Peer Tutoring <span>·</span> Prototype workspace</footer>
      </main>
    </div>
    <dialog ref={dialogRef} className="profile-dialog" onClose={() => setSelectedPerson(null)}>
      {selectedPerson && <><div className="dialog-header"><Avatar person={selectedPerson} large/>
        <button className="close-button" onClick={() => dialogRef.current?.close()} aria-label="Close profile">×</button></div>
        <h2>{selectedPerson.name}</h2><p className="muted">Fictional participant profile</p>
        <dl><div><dt>Roles</dt><dd>{selectedPerson.roles.map((r) => roleLabels[r]).join(', ')}</dd></div>
          <div><dt>Offers</dt><dd>{selectedPerson.offers.join(', ') || '—'}</dd></div>
          <div><dt>Needs</dt><dd>{selectedPerson.needs.join(', ') || '—'}</dd></div>
          <div><dt>Availability</dt><dd>{formatAvailability(selectedPerson.availability)}</dd></div></dl>
        {(isManager || selectedPerson.id === personId) && <button className="primary-button profile-edit" onClick={() => {
          setAvailabilityPersonId(selectedPerson.id);
          dialogRef.current?.close();
          navigate('availability');
        }}>Edit availability</button>}</>}
    </dialog>
  </div>;
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div></div>;
}
function Empty({ text }: { text: string }) { return <div className="empty">{text}</div>; }

function Root() {
  const [initial, setInitial] = useState<Workspace | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    workspaceRequest().then((data) => { if (active) { setInitial(data); setError(''); } })
      .catch(() => { if (active) setError('Could not load the tutoring workspace. Check that the server is running.'); });
    return () => { active = false; };
  }, [attempt]);
  if (initial) return <App initial={initial}/>;
  return <main className="content"><h1>Maybeck Peer Tutoring</h1>
    {error ? <><p role="alert" className="form-error">{error}</p><button className="primary-button" onClick={() => { setError(''); setAttempt(attempt + 1); }}>Retry</button></> :
      <p role="status">Loading the workspace…</p>}</main>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root/></StrictMode>);
