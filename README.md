# Maybeck Peer Tutoring

A responsive application for coordinating peer tutoring partnerships and sessions.
The prototype supports Project Manager, Tutor and Tutee views, including people
who hold multiple roles.

## Local development

Use Node.js 22 or newer and npm.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. The server starts an embedded PostgreSQL
database using PGlite and stores it under `.data/postgres`. No separate
database installation is needed for the local demonstration. The first start
creates the schema and loads fictional profiles, partnerships and sessions.

Choose a fictional participant in the header and use **View as** to switch
between their roles. Project Managers can review matches, edit availability,
schedule sessions and review change requests. Tutors and tutees can edit their
availability and request changes to their sessions.

**Program settings → Reset demo data** restores the local embedded database to
the fictional seed. This removes local demo changes for everyone using that
database. The option is available only in development with the embedded database.

## PostgreSQL and hosting

Set `DATABASE_URL` to use a PostgreSQL server instead of the embedded database.
Use a dedicated database for this prototype. The application applies its initial
schema migration and inserts fictional seed data on first initialization.

For a hosted build, run

```sh
npm run build
npm start
```

The server serves the built interface and API on `PORT`, defaulting to 3000.
For Render, use `npm ci && npm run build` as the build command and
`npm start` as the start command. Configure `DATABASE_URL` with the database
connection URL supplied by the hosting environment. The embedded database is
intended for local development because hosted filesystems may be temporary.

The profile selector is a fictional demonstration control. The app is still a
prototype and needs school decisions and a production identity workflow before
using real student records.

Earlier browser-local demo edits are not imported into the database. Phase 3
starts from the fictional seed on first initialization.

## Scheduling behavior

- Project Managers choose an active partnership, date, duration and available time.
- Both participants' availability and existing sessions are checked when saving.
- A person's commitments count across all roles. Concurrent bookings for the
  same person are serialized in database transactions.
- Cancellation retains the session record and frees the time.
- Participants can request cancellation or a new time. Project Managers approve
  or decline requests. Approval rechecks the proposed time.
- Availability uses the program time zone in `src/modules/program/settings.ts`.
- Project Managers can repeat a session every 1–4 weeks for 2–52 occurrences.
  Each occurrence is checked before the series is saved. Editing future
  occurrences preserves individually changed or cancelled sessions.
  Cancelling this and future occurrences also cancels future exceptions.
- The schedule offers individual and combined `.ics` downloads. Import the
  file into Google Calendar or another calendar application. Downloads use
  stable event IDs and can include the selected person's reminder preference.
  Manual imports do not synchronize subsequent changes automatically.
- Reminder preferences are stored per person. In-app reminders appear while
  the app is open, and calendar downloads include a display alarm when enabled.
- Matching considers the next 14 days and allows one active partnership per
  tutee and subject. Tutors may have multiple partnerships.

## Checks

```sh
npm test
npm run build
npm run check
```

The integration tests use an in-memory PostgreSQL instance to exercise
simultaneous bookings, rescheduling, cancellation requests, recurring series,
exceptions and reminder preferences. Unit tests cover calendar formatting and
daylight-saving transitions.

## Google Calendar

Use the schedule's **Download calendar** or **Calendar file** control to export
events. Google documents [calendar import](https://support.google.com/calendar/answer/37118).
Live synchronization remains a future decision. Maybeck needs to determine
calendar ownership, invitations and how changes should flow between systems
before a connected integration is implemented.

The schedule also offers **Open Google Calendar**, which opens a prefilled
event for review and saving in the selected Google account. It does not send
invitations automatically or select an organizer account in the backend.
Participants can confirm attendance, mark their session time unavailable, or
request a Meet link. A Project Manager can add a Meet URL created in Google
Calendar. Marking time unavailable updates that person's date availability and
leaves the session scheduled for review.

See [private session access](private-session-access.md) for the future
requirements and school decisions.

## Architecture

React and TypeScript render the interface. Vite serves the development app.
The Express API and PostgreSQL repository live in `server/`. Shared domain
logic lives in `src/modules/`. The initial schema is versioned in
`server/repository.ts`. The production server serves the same interface and API.

## Project documents

- [Project proposal](initial-guidelines.md)
- [Product and hosting plan](plan.md)
- [Development phases](phases.md)
- [Visual style guide](style-guide.md)
- [School review and pending decisions](pending-decisions.md)
- [Pilot review guide](pilot-guide.md)
- [Phase 6 feature review](phase-6-review.md)
- [Standalone decision review app](decision-review-app/README.md)
