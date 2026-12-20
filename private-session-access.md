# Private session access — future requirements

## Current state

The application uses fictional profile switching for demonstrations. Session
responses and calendar drafts are available in that demonstration. The app
does not yet provide private session pages or an authenticated student experience.
Do not use the demo selector as evidence of a person's identity.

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

## Calendar ownership

The current app opens a prefilled Google Calendar draft for a person to review
and save. A Project Manager can add a Meet URL supplied by Google Calendar.
Automatic sending, a configurable organizer account, and automatic Meet creation
remain future work. Maybeck should decide which account owns events, who receives
invitations, and how later changes are reflected in Google Calendar.

## To move forward with private session access, you’ll need to establish:
- Identity provider: Choose how users sign in, such as school-managed Google accounts.

- Role definitions: Confirm who qualifies as a tutor, tutee, or Project Manager.

- Session permissions: Decide who may view sessions, confirm attendance, request changes, and manage schedules.

- Multiple roles: Define how users with several roles experience the app.

- Privacy requirements: Confirm school policies for student data, consent, and retention.

- Review: Have a qualified security professional review the private-access design before deployment.