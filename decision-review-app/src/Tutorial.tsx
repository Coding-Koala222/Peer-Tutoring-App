type WorkspaceTab = 'decisions' | 'agenda' | 'history';

const lessons: { title: string; text: string; steps: string[]; destination?: WorkspaceTab; action?: string }[] = [
  {
    title: 'Start with the decision library',
    text: 'The library contains the school questions from the project register. The summary cards count decisions by their current status.',
    steps: ['Select a decision card to read the question, context and suggested starting point.',
      'Use the Status filter to narrow the list. Add a new decision or import an AI draft when needed.'],
    destination: 'decisions', action: 'Open review decisions',
  },
  {
    title: 'Record the school’s discussion',
    text: 'Suggested recommendations are starting points for discussion. Your changes save automatically to the shared workspace.',
    steps: ['Choose Pending, Needs information, Deferred or Decided.',
      'Record the outcome, decision owner, notes and any follow-up date.',
      'Use Decided only after school staff approve the outcome. Adjust proposed tasks to match it.'],
    destination: 'decisions', action: 'Review a decision',
  },
  {
    title: 'Build a meeting agenda',
    text: 'An agenda groups the questions for one meeting.',
    steps: ['Check Add to agenda on each relevant library card.',
      'Open Meeting agenda and enter the meeting title and date.',
      'Review each item during the meeting. Remove items that belong in a later meeting.'],
    destination: 'agenda', action: 'Open meeting agenda',
  },
  {
    title: 'Finalize the meeting',
    text: 'Finalizing saves a snapshot of the agenda in Meeting history.',
    steps: ['Check each decided item has an approved outcome, owner and at least one task.',
      'Confirm school approval when appropriate, then select Finalize meeting.',
      'Unresolved items remain in the summary and do not generate implementation tasks.'],
    destination: 'agenda', action: 'Open meeting agenda',
  },
  {
    title: 'Download the handoff',
    text: 'Handoff & history holds the finalized snapshots and their downloads.',
    steps: ['Download Decisions .md for the school’s decision summary.',
      'Download Tasks .md for the development assistant to implement approved work.',
      'Download the meeting backup if you need a copy of that meeting.'],
    destination: 'history', action: 'Open handoff & history',
  },
  {
    title: 'Share changes and keep a backup',
    text: 'Changes save automatically and newer versions load while this page is open whenever you are not editing.',
    steps: ['If another manager saves while you are editing, your draft is preserved. Export it before loading the latest version, then re-enter any missing changes.',
      'Use Export workspace at the bottom of the page to download all drafts and history.',
      'When shared storage is unavailable, changes stay in this browser.',
      'Use Restore backup to load a saved workspace. Review the replacement prompt first.',
      'Keep backups in a school-approved location and avoid private student information.'],
  },
];

export function Tutorial({ step, setStep, navigate }: {
  step: number; setStep: (step: number) => void; navigate: (tab: WorkspaceTab) => void;
}) {
  const lesson = lessons[step];
  return <section className="panel tutorial" aria-label="Decision Review tutorial">
    <div className="eyebrow">Getting started</div>
    <h2>How Decision Review works</h2>
    <p className="muted">Walk through the meeting workflow at your own pace.</p>
    <div className="tutorial-progress">
      <label htmlFor="tutorial-progress">Step {step + 1} of {lessons.length}</label>
      <progress id="tutorial-progress" value={step + 1} max={lessons.length}/>
    </div>
    <div className="tutorial-layout">
      <nav aria-label="Tutorial steps" className="tutorial-steps">{lessons.map((item, index) =>
        <button key={item.title} aria-current={step === index ? 'step' : undefined} onClick={() => setStep(index)}>
          {index + 1}. {item.title}
        </button>)}</nav>
      <div className="tutorial-lesson">
        <h3>{lesson.title}</h3><p>{lesson.text}</p>
        <ol>{lesson.steps.map((text) => <li key={text}>{text}</li>)}</ol>
        {lesson.destination && <button className="primary" onClick={() => navigate(lesson.destination!)}>{lesson.action}</button>}
        <div className="actions tutorial-actions">
          <button disabled={step === 0} onClick={() => setStep(step - 1)}>Previous</button>
          {step < lessons.length - 1 ? <button onClick={() => setStep(step + 1)}>Next step</button>
            : <button onClick={() => navigate('decisions')}>Finish tutorial</button>}
        </div>
      </div>
    </div>
  </section>;
}
