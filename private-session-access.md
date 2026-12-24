# Private session access — future requirements

## Current state

The main tutoring app uses a fictional profile selector and a **View as** role
menu for demonstrations. It does not authenticate participants or provide
private, identity-verified session pages. The selected name and role are not
proof of identity. The role-specific screens are a demo experience, not a
privacy boundary for real student information.

The app's current persistence is for the prototype: local development uses an
embedded PGlite database under `.data/postgres`; `DATABASE_URL` can connect it
to PostgreSQL. The stored workspace includes participant names and roles,
subjects, weekly availability and date exceptions, and an active flag.
Partnerships, sessions (time, duration, location and status), change requests,
attendance/unavailable responses, per-person reminder preferences and optional
Google Meet links are also stored. Cancelled sessions remain in the database.
The bundled people and sessions are fictional examples.

There is no participant intake, role-assignment or access-removal workflow, no
school-defined retention/deletion process, and no private-session authorization
in the tutoring app. The demo reset is available only in development with the
embedded database; it is not a production recovery plan. Do not enter real
student information until the school has approved the identity, access and
record-handling requirements and the private-access design has been reviewed.

The separate Decision Review app is not the tutoring app's identity system. It
supports Google sign-in through Firebase and checks for a verified
`@maybeckhs.org` email before shared-workspace access. That check does not prove
the person belongs to the school's Google Workspace organization or determine
their program role. Its shared PostgreSQL storage and proposed Vercel/Neon
deployment are separate from the tutoring app's current local prototype.

## Desired experience

- Each session has a link that opens the relevant session page in the deployed
  Maybeck application.
- A person must be signed in before viewing private session details.
- The assigned tutor, assigned tutee and Project Managers can review the session.
- Participants can confirm attendance, mark their own time unavailable, request
  a new time and request a Google Meet link.
- Project Managers can review requests and coordinate changes.
- A session link alone must never grant access to private information.

## School decisions and delivery

Maybeck should designate the owner of student identities and decide which school
sign-in experience and Project Manager roster will be used. The school’s
responsible implementation team should design and review the private-access
workflow before session links are enabled.

Agree on acceptance checks for signed-out visitors, unrelated participants,
assigned participants and Project Managers. Include changes to a partnership,
expired or withdrawn participation, and handling of student information in
calendar invitations. Enable real student links only after the school has
reviewed the completed workflow.

The school can compare school-managed Google Workspace sign-in, another
school-approved identity provider, or a controlled invitation process with
explicit account and role provisioning. Until one is approved and enforced by
the server, keep the tutoring app in fictional demo mode. A verified email
domain alone should not be treated as organizational membership or as a
participant's assigned tutor, tutee or Project Manager role.

## Calendar ownership

The current app opens a prefilled Google Calendar draft for a person to review
and save. A Project Manager can add a Meet URL supplied by Google Calendar.
Automatic sending, a configurable organizer account, and automatic Meet creation
remain future work. Maybeck should decide which account owns events, who receives
invitations, and how later changes are reflected in Google Calendar.

Calendar downloads currently include the tutoring subject, session time,
participant names, location and any saved Meet URL. The Google Calendar draft
includes the subject, time, location and Meet URL, but does not automatically
choose an organizer or send invitations. Imported calendar files and saved
drafts do not synchronize later edits or cancellations. Decide whether to use
names or less identifying labels, what details to include, and whether to keep
manual exports or pursue an approved connected calendar workflow.

## To move forward with private session access, you’ll need to establish:
- Identity provider: Choose how users sign in, such as school-managed Google accounts.

- Role definitions: Confirm who qualifies as a tutor, tutee, or Project Manager.

- Session permissions: Decide who may view sessions, confirm attendance, request changes, and manage schedules.

- Multiple roles: Define how users with several roles experience the app.

- Privacy requirements: Confirm school policies for student data, consent, and retention.

- Review: Have a qualified security professional review the private-access design before deployment.