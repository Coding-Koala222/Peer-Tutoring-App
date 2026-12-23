# School review — pending decisions

This register records decisions for Maybeck school staff. The working assumptions
below support fictional demonstrations and remain subject to school review.
No school approval is recorded yet. Project Managers can bring the questions to
the appropriate school owner and record the outcome here.

## Review process

For each item, record the decision, reviewer or responsible school team, date,
and any follow-up. Change the status to **Decided** or **Deferred** when the
school provides an answer. Keep previous decisions visible when they change.
Use **Pending** for unanswered questions. Avoid student names and private records.

## Program and matching

| ID | Question for school review | Current working assumption | Status |
| --- | --- | --- | --- |
| P01 | Who selects eligible tutors and tutees, confirms interest and provides orientation? | The school owns selection, eligibility and orientation. | Pending |
| P02 | Who creates participant profiles, assigns roles and removes inactive participants? | Project Managers coordinate the roster. One person may hold several roles. | Pending |
| P03 | Who maintains availability and how should changes be reviewed? | Participants edit availability and Project Managers coordinate changes. | Pending |
| P04 | Can a tutee have multiple tutors for one subject? | One active partnership per tutee and subject. | Pending |
| P05 | How many tutees may a tutor support? Are breaks or travel time required? | Multiple partnerships are allowed. Overlapping sessions are rejected, and no fixed cap or break is assumed. | Pending |
| P06 | How should matches be prioritized and who approves changes? | Rank by usable availability and let Project Managers approve eligible choices. | Pending |

## Scheduling and calendars

| ID | Question for school review | Current working assumption | Status |
| --- | --- | --- | --- |
| S01 | What session durations, frequency limits, time zone and school-day restrictions apply? | Program settings supply duration, frequency and time zone. Confirm school-specific limits. | Pending |
| S02 | Who approves cancellations, time changes and recurring series changes? | Project Managers review requests. Recurring sessions have a defined end. | Pending |
| S03 | What should happen when a participant declines or marks time unavailable? | Record the response and notify the Project Manager through the schedule for review. | Pending |
| S04 | Are attendance confirmations required, and should actual attendance be recorded separately? | Confirmation expresses intent to attend. Formal attendance tracking remains optional. | Pending |
| S05 | Which Google account should own events, and who may manage that account? | Calendar drafts are saved manually in the chosen Google account. Automatic sending is deferred. | Pending |
| S06 | Who receives invitations, and how should calendar edits, cancellations and duplicates be handled? | The app is the session record. Manual exports and drafts do not synchronize changes. | Pending |
| S07 | Who may request a Meet link and who creates or distributes it? | Participants may request one. A Project Manager records a manually created link. | Pending |
| S08 | Which reminders should be offered, when, and through which channels? | Personal in-app reminders appear while the app is open. Calendar exports can include alarms. | Pending |

## Student experience and privacy

| ID | Question for school review | Current working assumption | Status |
| --- | --- | --- | --- |
| V01 | Which school sign-in experience should students and Project Managers use, and who owns the roster? | Fictional profile switching is for demonstrations. Private session access awaits school review. | Pending |
| V02 | Who should see session details and be able to request changes or confirm attendance? | The intended audience is the assigned tutor, assigned tutee and Project Managers. | Pending |
| V03 | How should a person with multiple roles move between views, and what happens after a role or partnership ends? | One profile supports multiple role views. The school needs to define changes and withdrawal. | Pending |
| V04 | What participant information is necessary, what may each role see, and what consent is required? | Use fictional profiles until the school confirms requirements. | Pending |
| V05 | How long should records be kept, and who handles correction or deletion requests? | No school retention period has been established. | Pending |
| V06 | What student information may appear in calendar invitations and shared links? | Review invitation contents and private session access before a real student pilot. | Pending |

## Pilot and operations

| ID | Question for school review | Current working assumption | Status |
| --- | --- | --- | --- |
| O01 | Who owns hosting, billing and the deployment account? What budget is approved? | Render is the proposed initial host. Costs in plan.md are estimates. | Pending |
| O02 | Who handles support, scheduling disputes, service problems and recovery? | School and technical owners are to be named before the pilot. | Pending |
| O03 | Who reviews pilot feedback and decides whether the pilot can launch? | Review fictional workflows with representatives of all three roles using [the pilot guide](pilot-guide.md). School review remains pending. | Pending |
| O04 | Which optional features are worth adding, such as goals, check-ins or partnership feedback? | Defer optional features until the core workflow is validated. | Pending |
| O05 | Who owns the Decision Review app, meeting backups and shared records? Is browser-local storage sufficient? | The app supports a shared PostgreSQL workspace, automatically saves edits and checks for newer shared versions while open, and preserves local drafts during conflicting edits. Vercel and Neon are proposed for hosting and storage. Firebase Authentication and server-side checks restrict shared workspace access to verified `@maybeckhs.org` accounts. School ownership and record handling remain pending. | Pending |
| O06 | Should Decision Review require verified email on the school domain or Google Workspace organization-level SSO? | The prototype uses Firebase Authentication and checks for a verified `@maybeckhs.org` email. This is a technical working assumption, not school approval or proof of Workspace membership. | Pending |

## Phase 6 feature decisions

| ID | Question for school review | Current working assumption | Status |
| --- | --- | --- | --- |
| F01 | Who records actual attendance, which statuses count, and how are corrections handled? | The preview lets a Project Manager choose present, absent or excused. | Pending |
| F02 | Who writes, reviews and completes goals, and what should a goal belong to? | The preview uses one short tutee goal per partnership. | Pending |
| F03 | Who completes check-ins, when are they due, and who follows up? | The preview offers a voluntary tutee response for a sample session. | Pending |
| F04 | Who submits and reviews partnership feedback, and who sees it? | The preview offers a tutee response with three example choices. | Pending |
| F05 | What information, retention period and correction process apply to each selected feature? | Preview entries are temporary fictional examples. No program records are stored. | Pending |

See [Phase 6 review](phase-6-review.md) for the demonstration scope and remaining work.

## Decision history

No school decisions have been recorded yet. Add entries here as reviews occur.

## Maintenance for AI assistants

Whenever you change the project, review this register for new or changed school
decisions. Update affected entries in the same change, including working
assumptions, status and relevant follow-up. Add new IDs for new questions.
Preserve recorded school decisions and their history. Never mark an assumption
as approved without an explicit school decision. If no decisions are affected,
leave the register unchanged and note that review in the completion summary.
