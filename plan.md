# Peer Tutoring App — Project Plan

## 1. Purpose

Build a responsive web app for Maybeck to match approved peer tutors and tutees and coordinate sessions. The school handles participant selection, eligibility and orientation. Project Managers oversee partnerships and scheduling.

## 2. Scope

The first release should support fictional participant profiles, multiple roles per person, availability, match suggestions, manual partnership decisions and conflict-free sessions. Tutors may work with multiple tutees. The same person may be a tutor, tutee and Project Manager.

Add recurring sessions, cancellations, rescheduling, reminders and Google Calendar integration in subsequent milestones. Consider attendance, goals, check-ins and partnership feedback only after the core workflow is validated.

## 3. Application approach

Use a modular monolith with a responsive browser interface and one relational database. Keep the modules in one deployable application initially. Separate the participant, availability, matching, scheduling, calendar and program settings logic within the codebase.

Suggested starting stack: TypeScript for the application, a component-based web interface, a server application and PostgreSQL for persistent data. Choose the specific framework after checking the team's familiarity and deployment options. For early interface experiments, use fictional data in memory or local storage and keep persistence behind a repository interface.

## 4. Roles and screens

One person has one profile and may hold several roles. Offer a role selector when more than one role is available. Preserve the person's identity and show the active view clearly.

### Project Manager

- Dashboard showing unmatched participants, proposed matches, active partnerships and upcoming sessions.
- Participant directory with subjects, roles and availability.
- Match review with explanations, manual selection and partnership adjustments.
- Schedule view for creating, changing and cancelling sessions.
- Program settings for session duration, frequency and relevant limits.

### Tutor

- View all current tutees and their sessions.
- Update availability and subject preferences where the program allows.
- Review upcoming sessions and request changes.

### Tutee

- View the assigned tutor or an unmatched status.
- Update availability where the program allows.
- View upcoming sessions and request changes.

## 5. Data model

| Entity | Main information | Relationships |
| --- | --- | --- |
| Person | ID, display name, active status | Has roles and availability |
| Role | Tutor, Tutee, Project Manager | Many roles per person |
| Subject | Name | Linked to tutor offerings and tutee needs |
| Participant subject | Person, subject, participation type | Supports different subjects by role |
| Availability | Person, weekday, start, end, time zone | Multiple windows per person |
| Availability exception | Person, date, changed window or absence | Overrides the weekly pattern |
| Partnership | Tutor, tutee, subject, status | One tutor may have many partnerships |
| Session | Partnership, start, end, status | Belongs to a partnership |
| Recurrence | Pattern, time zone, end condition | Groups recurring sessions |
| Program settings | Duration, frequency, program time zone | Applies to the program |
| Calendar link | Session or series reference, external event ID, sync status | Added during integration |

Keep a single person identifier across roles. Store session times consistently and display them in the program time zone. Define how recurring sessions and exceptions are represented before implementing recurrence.

## 6. Matching rules

1. Select active tutors who offer the requested subject.
2. Intersect the tutor's and tutee's availability.
3. Remove windows that cannot fit the configured session duration or conflict with existing sessions.
4. Rank candidates by the number of usable meeting windows. Use a stable tie-breaker so results are reproducible.
5. Show the matching subject, available times and any relevant constraints.
6. Let a Project Manager approve a suggestion or select another eligible tutor.

A tutor can have multiple partnerships. Check capacity against actual session commitments and any program limit once the school defines one. Show unmatched participants and the reason no suggestion is available. Recheck availability when approving and scheduling because it may have changed.

## 7. Scheduling workflow

1. Select an approved partnership.
2. Find overlapping availability long enough for the session.
3. Display candidate times and existing commitments.
4. Create a session after checking both people's calendars.
5. Show the session in each relevant role view.
6. For a change, check the proposed time again and update the session status.

Check conflicts by person across every role. A person tutoring one student cannot simultaneously attend a session as a tutee. Treat adjacent sessions as non-overlapping unless the program introduces a travel buffer.

For recurring sessions, define an end date or occurrence count and handle a single occurrence change separately from changes to a series. Validate each occurrence against existing commitments.

## 8. Google Calendar

Start with downloadable calendar files for a prototype. Google Calendar supports importing calendar files, with limitations on imported guest and conference information. See [Google Calendar import help](https://support.google.com/calendar/answer/37118).

For a later connected experience, evaluate authorized event creation through the [Calendar API](https://developers.google.com/workspace/calendar/api/guides/create-events). Google documents [recurring events](https://developers.google.com/workspace/calendar/api/guides/recurringevents) and [reminders](https://developers.google.com/workspace/calendar/api/concepts/reminders).

Decide whose calendar owns events, whether invitations are needed and how changes flow back to the app. Track external event IDs and synchronization status so retries do not create duplicates. Keep the app's session record as the initial source of truth. Surface failed synchronization for follow-up.

## 9. Delivery milestones

### Milestone 1 — Foundation and screen sketches

- Define fictional participants, subjects and overlapping roles.
- Sketch the three dashboards, role selector and navigation.
- Establish the application structure and shared data types.
- Demonstrate navigation between role views.

### Milestone 2 — Availability and matching

- Build weekly availability editing and overlap calculation.
- Generate explainable suggestions and unmatched lists.
- Let Project Managers approve and adjust partnerships.
- Demonstrate one tutor with multiple tutees.

### Milestone 3 — Scheduling

- Create one-time sessions from approved partnerships.
- Detect cross-role conflicts and show sessions in all relevant views.
- Add cancellation and rescheduling.
- Persist data in the relational database.

### Milestone 4 — Recurrence and calendar

- Add bounded recurring sessions and occurrence changes.
- Provide calendar export and evaluate direct Google Calendar integration.
- Add reminder preferences and define how notifications are delivered.
- Test the full workflow with fictional profiles.

### Milestone 5 — Pilot readiness

- Review workflows with Project Managers, tutors and tutees.
- Confirm school decisions on participant data, access, retention and operational ownership.
- Improve accessibility, mobile layouts, empty states and error messages.
- Document setup, program configuration and pilot support.

## 10. Testing and acceptance

Use fictional data throughout development. Include examples of a tutor with two tutees, a person with both tutor and tutee roles, an unmatched student, overlapping sessions and a changed availability window.

Verify that:

- Suggestions require the correct subject and sufficient overlapping time.
- Manual choices are revalidated before approval.
- A person cannot be double-booked across roles.
- Cancellation frees the occupied time.
- Rescheduling updates the views and rejects conflicts.
- Recurrence handles exceptions and respects the end condition.
- Calendar export has the intended dates and time zone.
- Each role view presents its relevant information and works on a narrow screen.

## 11. Decisions for Maybeck

- Who enters and maintains availability?
- Can a tutee have more than one active tutor per subject?
- Are there tutor workload limits or required breaks?
- Who approves match changes and rescheduling requests?
- What session lengths and frequencies should be offered?
- Which calendar owns events and who receives invitations or reminders?
- What participant information should each role see, and how long should records be retained?

## 12. First working demonstration

A Project Manager opens fictional profiles, reviews a suggested match, approves the partnership and schedules a mutually available session. The tutor sees the session alongside another tutee's session. The tutee sees their own upcoming session. A participant with two roles cannot be scheduled twice at the same time.


## 13. Hosting plan — Render

### Recommended architecture

Use Render for the initial hosted deployment. Run the responsive interface and server logic together as one web service, backed by a separate Render PostgreSQL instance. The three role views share the same application and database.

Develop locally with fictional data. Deploy demonstrations to Render after the core navigation works. Use paid compute for a school pilot and confirm school ownership and data requirements before introducing real participant records.

### Estimated monthly cost

Render's published example uses the following starting configuration in USD.

| Component | Monthly estimate |
| --- | ---: |
| Hobby workspace | $0 |
| Starter web service, 512 MB RAM | $7 |
| PostgreSQL compute, 256 MB RAM | $6 |
| PostgreSQL storage, 5 GB | $1.50 |
| Total | $14.50 |

These are planning estimates from [Render hosting pricing](https://render.com/hosting/web-apps). Verify prices and allowances before deploying. Additional services, storage, outbound traffic and applicable taxes can increase the bill. Hobby workspace and paid compute are separate choices. A Pro workspace may be useful for team features but is not required merely to run paid services.

The entry database has limited memory. Measure actual usage and increase capacity if needed. A single database instance does not provide high availability.

### Deployment workflow

1. Run the application and tests locally with fictional profiles.
2. Connect the project repository and selected deployment branch to a Render web service.
3. Configure build and start commands to match the chosen application framework.
4. Create PostgreSQL in the same region and provide its internal connection URL to the server through environment configuration.
5. Run database migrations as part of the release workflow and verify the application against the deployed database.
6. Open the generated onrender.com address and check all three role views, matching and scheduling.
7. Optionally connect a school-owned domain once the school has chosen the address.

Render can deploy automatically when the linked branch changes. Choose automatic or manual deployment according to the team's release process. Keep deployment configuration and repeatable setup instructions in the repository.

### Development and pilot environments

Free web services can sleep after 15 minutes of inactivity and may take about a minute to start. Free PostgreSQL expires after 30 days and does not include automated backups. Use free services only for temporary demonstrations with fictional data. Paid web services stay running while enabled.

Paid PostgreSQL includes recovery capabilities. Confirm the applicable recovery window and test a restoration before relying on the service for a pilot. Keep durable application data in PostgreSQL because the web service's local filesystem is temporary.

### Trade-offs

Render manages much of the hosting and database infrastructure. The team still maintains application code, migrations, tests and program workflows. A DigitalOcean Droplet offers more server control and can cost less when the team operates PostgreSQL itself, with additional maintenance and recovery responsibilities.

Background workers or scheduled jobs may be needed for reminders and calendar synchronization. Render bills additional services separately. Start with the web service and database and add capacity when the implemented workflows require it.

### Operational ownership

Before the pilot, agree with Maybeck on who owns the hosting workspace and billing, who reviews service health and costs, who handles failed deployments, and who manages database recovery. Confirm the school's requirements for participant information and retention. Document the agreed support contacts and recovery procedure.

### References

- [Render web application hosting and example costs](https://render.com/hosting/web-apps)
- [Render pricing](https://render.com/pricing)
- [Node deployment guide](https://render.com/docs/deploy-node-express-app)
- [Free service limitations](https://render.com/docs/free)
- [PostgreSQL recovery and backups](https://render.com/docs/postgresql-backups)

