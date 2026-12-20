# Peer Tutoring App — Development Phases

## How to use this guide

Read [plan.md](plan.md) and [initial-guidelines.md](initial-guidelines.md) before implementation. This guide breaks the plan into sequential work packages for an AI development assistant. Implement one phase at a time, validate its acceptance criteria, and record unfinished work before advancing. Treat proposed defaults as revisable when Maybeck makes a decision.

For each phase:

1. Inspect the current repository and existing implementation before changing files.
2. Implement the smallest complete workflow described in the phase.
3. Add or update automated tests for the behavior and run the available checks.
4. Review the interface at desktop and narrow widths where applicable.
5. Record completed tasks, test results, decisions and remaining questions in the project documentation.

Use fictional participants throughout development. Keep the school responsible for participant selection, eligibility and orientation. Use “Project Manager” consistently in interface text, documentation and code-facing descriptions.

## Shared design decisions

- Build a responsive web application as a modular monolith with a relational database.
- Prefer TypeScript and PostgreSQL as proposed in the plan. Select the interface and server framework during Phase 1 and document the choice.
- Give each person one identity with any combination of Tutor, Tutee and Project Manager roles. A role selector changes the view while retaining the same person.
- Model each tutor–tutee–subject relationship as a partnership. A tutor may have multiple active partnerships.
- Treat availability and booked time as belonging to the person across all roles.
- Use the application session record as the initial source of truth for calendar exports and later synchronization.
- Keep attendance, goals, check-ins and feedback outside the initial core workflow.

## Phase 1 — Foundation and navigation

### Goal

Establish the application structure and demonstrate the three role views using fictional profiles.

### Dependencies

The project proposal and plan are available. Framework and deployment choices remain open.

### Tasks

- Inspect the workspace and choose the application framework and package manager. Document setup and development commands.
- Organize modules for participants, availability, matching, scheduling, calendar and program settings.
- Define shared types for people, roles, subjects, partnerships and sessions.
- Create fictional fixtures covering a tutor with two tutees, a person with multiple roles and an unmatched tutee.
- Build the application shell, role selector and initial dashboards.
- Show useful empty states when a person has no partnerships or sessions.

### Acceptance criteria

- The app starts from documented commands.
- A fictional person with several roles can switch views without changing identity.
- Each dashboard shows the appropriate fictional information.
- Automated checks cover shared types and role selection where practical.

### Deliverables

Runnable application shell, fixture data, navigation and setup documentation.

## Phase 2 — Availability and matching

### Goal

Enable Project Managers to review and approve explainable tutor suggestions.

### Dependencies

Phase 1 role views, participant types and fixtures.

### Tasks

- Build weekly availability editing with multiple windows per day.
- Represent date-specific exceptions and reject windows whose end is before or equal to their start.
- Use the configured program time zone and session duration when calculating overlap.
- Filter candidates by active status and matching subject.
- Calculate usable overlapping windows and exclude existing session commitments.
- Rank candidates by usable windows with a deterministic tie-breaker.
- Display the subject, overlapping times and reasons for an absent suggestion.
- Support approval and manual selection of eligible tutors. Revalidate at approval.
- Display active partnerships and unmatched tutees in the Project Manager view.

### Acceptance criteria

- A tutor with two compatible tutees can receive two partnerships.
- Candidates without the subject or sufficient overlap are excluded.
- Repeated calculation with the same inputs produces the same ordering.
- Manual choices follow the same eligibility rules.
- Availability changes invalidate stale suggestions when rechecked.

### Tests

Cover intersecting and adjacent windows, insufficient duration, date exceptions, ties, unmatched participants and multiple partnerships.

## Phase 3 — Session scheduling and persistence

### Goal

Complete the first end-to-end matching and scheduling workflow with persistent data.

### Dependencies

Approved partnerships and availability calculations from Phase 2.

### Tasks

- Add persistent storage for participants, roles, subjects, availability, partnerships, sessions and program settings.
- Create repeatable migrations and a fictional seed dataset.
- Provide a schedule view and candidate times for an approved partnership.
- Validate both participants' availability and existing commitments when saving.
- Ensure simultaneous scheduling attempts cannot create overlapping sessions for the same person.
- Support cancellation and rescheduling with updated views for both participants.
- Show upcoming sessions in Tutor and Tutee views and all relevant sessions in the Project Manager view.
- Define how session change requests are recorded and reviewed. Until the school decides otherwise, route requests to a Project Manager.

### Acceptance criteria

- Data survives an application restart.
- A Project Manager can approve a partnership and schedule a session.
- The tutor sees sessions for all assigned tutees.
- A person acting in two roles cannot be booked twice at the same time.
- Cancelling frees the time and rescheduling rechecks conflicts.
- Concurrent attempts for the same time result in at most one successful booking.

### Tests

Cover persistence, booking conflicts across roles, simultaneous bookings, cancellation, rescheduling and role-specific session display.

## Phase 4 — Recurrence and calendar integration

### Goal

Support repeated sessions and calendar sharing with clear handling of changes.

### Dependencies

Stable one-time scheduling and persistent session records.

### Tasks

- Define recurrence patterns with a time zone and an end date or occurrence count.
- Preview generated occurrences and validate each against existing commitments.
- Support changes to one occurrence and define changes to the remaining series.
- Add downloadable calendar files with correct start, end and time zone information.
- Document calendar ownership, invitation expectations and synchronization direction with Maybeck before connecting live calendars.
- If direct integration is approved, implement event creation and updates through the Google Calendar API, retaining external event IDs and synchronization status.
- Define reminder preferences and the delivery method. Show synchronization failures for follow-up.

### Acceptance criteria

- Recurring sessions stop at the selected boundary.
- Conflicting occurrences are identified before a series is saved.
- Changing one occurrence leaves the others unchanged.
- Exported calendar entries show the intended times.
- Repeated synchronization does not create duplicate events.

### References

[Google Calendar event creation](https://developers.google.com/workspace/calendar/api/guides/create-events), [recurring events](https://developers.google.com/workspace/calendar/api/guides/recurringevents), [reminders](https://developers.google.com/workspace/calendar/api/concepts/reminders) and [calendar import](https://support.google.com/calendar/answer/37118).

## Phase 5 — Pilot readiness

### Goal

Prepare a usable pilot for review with Maybeck.

### Dependencies

Core workflows have passed their acceptance checks.

### Tasks

- Walk through realistic fictional scenarios with Project Managers, tutors and tutees.
- Review navigation, keyboard usability, readable labels, narrow layouts and empty states.
- Improve error messages and recovery from invalid scheduling inputs.
- Confirm program settings, participant information needs, record retention and operational ownership with the school.
- Document installation, configuration, sample data, routine operation and support contacts.
- Record pilot feedback and prioritize improvements.

### Acceptance criteria

- Each role can complete its primary workflow without developer assistance.
- Known limitations and outstanding school decisions are documented.
- Setup and test instructions work from a clean checkout.
- Pilot owners can identify who handles scheduling and support questions.

## Phase 6 — Optional program features

### Goal

Evaluate attendance, goals, session check-ins and partnership feedback after the core workflow is proven.

### Tasks

- Ask Maybeck to prioritize the optional features and define who records and reviews each item.
- Design minimal data structures and views for the selected feature.
- Add tests for the agreed workflow and update the documentation.

### Acceptance criteria

Each selected feature has an agreed purpose, clear ownership and working tests. Defer unselected features.

## Cross-phase verification

- Use deterministic fictional fixtures and automated tests for matching and scheduling rules.
- Test date boundaries, time zones and daylight-saving transitions when implementing date-based scheduling.
- Keep role switching, partnership visibility and session displays consistent with the active view.
- Review changes against the phase scope before marking it complete.
- Record commands run and failures that remain unresolved.

## Decisions to track

| Question | Initial working assumption | Decision owner |
| --- | --- | --- |
| Who maintains availability? | Participants can propose changes and Project Managers coordinate them. | Maybeck |
| Can a tutee have multiple tutors per subject? | Start with one active partnership per subject. | Maybeck |
| How many tutees can a tutor support? | Allow multiple without a fixed cap; prevent time conflicts. | Maybeck |
| Who approves schedule changes? | Project Managers review requests. | Maybeck |
| Which durations and frequencies apply? | Make these program settings. | Maybeck |
| Who owns calendar events and reminders? | Use local exports until ownership is agreed. | Maybeck |
| What participant information is needed and retained? | Use fictional data until the school confirms requirements. | Maybeck |

## Phase completion record

For each completed phase, record the implementation summary, tests run, acceptance results, decisions made and remaining work. If a decision blocks a later phase, identify the specific decision and continue independent work where possible.

### Phase 1 — Implementation record

The prototype uses React, TypeScript, Vite and npm. Shared domain types and fictional
fixtures support the Project Manager, Tutor and Tutee dashboards. The participant
selector and role navigation demonstrate people with multiple roles. Directory,
partnership and schedule views are read-only.

The production build and six automated tests passed. Browser review confirmed
the narrow-screen navigation and switching between Tutor and Tutee views.
Setup commands are in [README.md](README.md).

Phase 2 will add editable availability, matching suggestions and partnership
approval. Persistent storage and scheduling changes remain planned for Phase 3.

### Phase 2 — Implementation record

Weekly availability and date exceptions are editable in each role's workspace.
Project Managers can select a participant to edit. Matching evaluates subject
requests over the next 14 days, subtracts existing session commitments across
roles, and ranks eligible tutors by usable windows with a stable tie-breaker.
Project Managers can choose any eligible tutor and approve a partnership.

The prototype stores availability and partnerships in browser local storage.
Program settings includes a confirmed reset to the fictional seed data.
The current working assumption is one active partnership per tutee and subject.
Availability is interpreted in the program time zone.

The production build and 16 automated tests passed. Browser review verified
approval, persistence on reopening, date validation, saving and demo reset.
Phase 3 remains responsible for shared database persistence, session creation,
cancellation and rescheduling.

### Phase 3 — Implementation record

The Express API now stores participants, availability, partnerships, sessions
and change requests in PostgreSQL. Local development uses a persistent embedded
PGlite database. Set `DATABASE_URL` to use a PostgreSQL server for hosting.
The initial schema migration and fictional seed are applied on first start.

Project Managers can schedule, reschedule and cancel sessions. Tutors and
tutees can request a new time or cancellation. Project Managers review those
requests, and approval checks availability and conflicts again.

Booking transactions lock both participants before checking commitments.
Cancelled sessions retain their records and release their time. The application
uses the program time zone for availability and scheduling.

The production build and 17 tests passed, including an in-memory PostgreSQL
integration test for concurrent bookings, rescheduling and cancellation requests.
Browser review verified the booking form and available-time suggestions.

The external PostgreSQL adapter has not been exercised against a separate
hosted database. The fictional profile selector remains a demonstration control.
Phase 4 covers recurrence, calendar export and integration.

### Phase 4 — Implementation record

The schedule supports bounded weekly series with 1–4 week intervals and
2–52 occurrences. The server validates all occurrences in a transaction.
Individual changes are retained as exceptions. Project Managers can update
future regular occurrences or cancel this and future occurrences.

The schedule exports individual or combined iCalendar files. Reminder
preferences are stored per person and appear as in-app reminders while the
app is open. Enabled preferences also produce display alarms in exports.
Calendar files require manual import and do not synchronize later edits.

The production build and 22 automated tests passed. Tests cover daylight-saving
changes, iCalendar formatting, series conflicts, exceptions and reminder storage.
Browser review verified the recurring-session controls.

Live Google Calendar synchronization remains pending decisions on calendar
ownership, invitations and synchronization direction. The [README](README.md)
documents the current export workflow.

### Scheduling responses and calendar drafts

Participants can confirm attendance, mark their own session time unavailable,
and request a Meet link. Marking time unavailable updates date-specific
availability and flags the session for Project Managers. Rescheduling clears
attendance responses for the old time.

The schedule opens a prefilled Google Calendar draft for manual review and
saving. Project Managers can record a Meet URL created in Google Calendar.
Automatic event sending and Meet creation remain pending calendar ownership
decisions. [Private session access](private-session-access.md) records the
requirements for a future school-reviewed sign-in experience.

### Phase 5 — Pilot preparation in progress

Added keyboard navigation improvements, a skip link, mobile navigation close
controls and clearer match approval feedback. The [pilot review guide](pilot-guide.md)
provides fictional scenarios for each role and a feedback process.

The production build and 26 automated tests passed. Browser inspection verified
the narrow navigation and matching views. The [school decision register](pending-decisions.md)
was reviewed and updated with the walkthrough reference.

School-led workflow review, broader accessibility testing, clean-checkout setup
verification and named pilot support owners remain outstanding. Private session
access and live calendar integration remain pending school decisions.

### Phase 6 — Fictional feature preview

The Program preview demonstrates actual attendance, a short learning goal,
session check-ins and partnership feedback using temporary fictional entries.
The preview does not change the database. The production build and 29 tests
passed. Browser inspection confirmed sample attendance, goal and check-in views.

School priorities and ownership remain pending. See [phase-6-review.md](phase-6-review.md)
and the F01–F05 entries in [pending-decisions.md](pending-decisions.md).
Implement persistent program workflows only for features the school selects.

