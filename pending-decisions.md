# School review — pending decisions

This register is for Maybeck school staff. The questions are written for a
non-technical audience and ordered by a suggested review priority. The rank and
High/Medium/Low labels are planning suggestions only, not school decisions.
Every item remains **Pending**; the working assumptions support fictional
demonstrations and have not been approved.

## Review process

Project Managers can bring these questions to the appropriate school owner.
Record the school's answer, reviewer or responsible team, date, and any
follow-up. Mark an item **Decided** or **Deferred** only after school staff
respond. Keep previous decisions visible when they change. Avoid student names
and private records.

## Suggested priority order

| Rank | Priority | ID | Question for school review | Current working assumption | Status |
| ---: | --- | --- | --- | --- | --- |
| 1 | High | V04 | What information about students is truly needed, who may see it, and what permission is needed before collecting it? | Use fictional profiles until the school confirms requirements. | Pending |
| 2 | High | V05 | How long should program records be kept, and who handles requests to correct or delete them? | No school retention period or correction/deletion workflow has been established. The prototype retains cancelled sessions. | Pending |
| 3 | High | V01 | How will students and Project Managers sign in, and who keeps the participant list up to date? | The tutoring app uses fictional profile switching; it has no participant sign-in or identity verification. Private session access awaits school review. | Pending |
| 4 | High | V02 | Who may see each session's details, ask for a change, or confirm plans to attend? | The assigned tutor, assigned tutee and Project Managers are the intended audience. The prototype does not enforce private, identity-based access. | Pending |
| 5 | High | V06 | What student information, if any, may appear in calendar invitations and shared links? | Calendar downloads include the subject, time, participant names, location and any saved Meet link. Review contents and private access before a real student pilot. | Pending |
| 6 | High | V03 | What should happen when someone takes on or leaves a role or partnership, and how should they switch between views? | One profile supports multiple role views. The school needs to define changes and withdrawal. | Pending |
| 7 | High | O05 | Who is responsible for the Decision Review app, its shared records and backups? Are records saved only in one person's browser enough? | Decision Review supports local PGlite and shared PostgreSQL with automatic saving; hosted Vercel/Neon use is proposed. School ownership and backup/record handling remain pending. | Pending |
| 8 | High | O06 | Should app access require a verified school email, or should it be limited to school-managed Google accounts? | Decision Review uses Firebase Google sign-in and checks for a verified `@maybeckhs.org` email. This is separate from the tutoring app and does not prove Workspace membership. | Pending |
| 9 | High | O01 | Who owns and pays for the app's hosting, and what budget is approved? | Render is the proposed initial host. Costs in [the plan](plan.md) are estimates. | Pending |
| 10 | High | O02 | Who should people contact about scheduling disputes or app problems, and who is responsible for restoring service or records? | School and technical owners are to be named before the pilot. | Pending |
| 11 | High | P01 | Who decides which tutors and tutees may join, confirms they want to take part, and provides orientation? | The school owns selection, eligibility and orientation. | Pending |
| 12 | High | P02 | Who creates participant profiles, keeps their roles current, and removes people who are no longer active? | Project Managers coordinate the roster. One person may hold several roles. | Pending |
| 13 | High | P04 | May a tutee work with one tutor or more than one tutor in the same subject at a time? | One active partnership per tutee and subject. | Pending |
| 14 | High | P05 | How many tutees may one tutor support, and should sessions include breaks or travel time? | Multiple partnerships are allowed. Overlapping sessions are rejected; no fixed cap or break is assumed. | Pending |
| 15 | High | P06 | What should make one tutor match a better fit than another, and who approves a match or a change? | Rank by usable availability and let Project Managers approve eligible choices. | Pending |
| 16 | High | S01 | How long should sessions be, how often may they happen, and what days, times and time zone should the app use? | The prototype defaults to 45 minutes, lets a Project Manager choose 5–240 minutes per session, and uses America/Los_Angeles. Program-wide limits remain undecided. | Pending |
| 17 | High | S02 | Who approves a cancellation, a time change, or a change to a repeating schedule? | Project Managers review requests. Recurring sessions have a defined end. | Pending |
| 18 | High | S03 | When someone declines a session or becomes unavailable, who should be told and what should happen next? | Record the response and notify the Project Manager through the schedule for review. | Pending |
| 19 | Medium | P03 | Who updates availability, and how should changes be shared and reviewed? | Participants edit availability and Project Managers coordinate changes. | Pending |
| 20 | Medium | S05 | Which calendar account should hold the program's events, and who may manage it? | Calendar drafts are saved manually in the chosen Google account. Automatic sending is deferred. | Pending |
| 21 | Medium | S06 | Who should receive calendar invitations, and how should changes or cancellations be kept from creating duplicate events? | The app is the session record. Manual exports and drafts do not synchronize changes. | Pending |
| 22 | Medium | S07 | Who may ask for an online meeting link, and who creates and shares it? | Participants may request one. A Project Manager records a manually created link. | Pending |
| 23 | Medium | S08 | What reminders would be useful, when should they arrive, and how should people receive them? | In-app reminders appear while the app is open. Calendar exports can include alarms. | Pending |
| 24 | Medium | S04 | Should people confirm that they plan to attend, and should the program separately record who actually attended? | Confirmation expresses intent to attend. Formal attendance tracking remains optional. | Pending |
| 25 | Medium | O03 | Who reviews feedback from the pilot and decides whether it is ready to launch? | Review fictional workflows with representatives of all three roles using [the pilot guide](pilot-guide.md). School review remains pending. | Pending |
| 26 | Low | O04 | After the core workflow is tested, which optional features, if any, should the program consider adding? | Defer optional features until the core workflow is validated. | Pending |
| 27 | Low | F01 | If actual attendance is recorded, who records it, what choices are needed, and how can a mistake be corrected? | The preview lets a Project Manager choose present, absent or excused. | Pending |
| 28 | Low | F02 | Who sets and reviews goals, and should each goal be about a subject or a tutoring partnership? | The preview uses one short tutee goal per partnership. | Pending |
| 29 | Low | F03 | Who answers session check-ins, when are they due, and who follows up on a response? | The preview offers a voluntary tutee response for a sample session. | Pending |
| 30 | Low | F04 | Who may give feedback about a tutoring partnership, who reviews it, and who can see it? | The preview offers a tutee response with three example choices. | Pending |
| 31 | Low | F05 | For any optional feature the school chooses, what information is needed, who may see it, and how long is it kept? | Preview entries are temporary fictional examples. No program records are stored. | Pending |

See [Phase 6 review](phase-6-review.md) for optional-feature demonstrations and
remaining work.

## Decision history

No school decisions have been recorded in this register. Add entries here as
school reviews occur.

## Maintenance for AI assistants

Whenever you change the project, review this register for new or changed school
decisions. Update affected entries in the same change, including working
assumptions, status and relevant follow-up. Add new IDs for new questions.
Preserve recorded school decisions and their history. Never mark an assumption
as approved without an explicit school decision. If no decisions are affected,
leave the register unchanged and note that review in the completion summary.
