# Maybeck Decision Review

A standalone meeting workspace for school Project Managers. It runs independently
of the peer tutoring app and exchanges files with the development project.

## Run locally

Use Node.js 22 or newer. From this folder run

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Run `npm run check` to build and test the app.
The production output is in `dist/`. `npm run preview` serves that build along
with the local API middleware and embedded workspace database. Use the Firebase
web app configuration for local development and Vercel.

Choose **Help & tutorial** in the app for a guided walkthrough of the library,
review forms, agenda, finalization, downloads and workspace backups.

From the repository root, you can also run

```sh
npm --prefix decision-review-app ci
npm run dev:decisions
```

The decision app defaults to http://127.0.0.1:5174. The tutoring app can run
separately with `npm run dev`.

## Meeting checklist

The navigation follows three steps, **Review decisions**, **Meeting agenda**
and **Handoff & history**. The decision browser includes search, topic and
status filters. Select a question to open its review form.

- [ ] Open **Review decisions** to see the questions from the project register.
  The app adds missing project questions automatically.
- [ ] Choose **Import AI drafts** and select the downloaded or AI-prepared JSON.
  Existing IDs are kept unchanged.
- [ ] Review each question, adjust proposed tasks and add it to the agenda.
- [ ] Open **Meeting agenda** and enter the meeting title and date.
- [ ] Record outcomes, owners, notes and follow-up dates during discussion.
- [ ] Mark an item **Decided** only after school staff approve the outcome.
- [ ] Confirm approval and select **Finalize meeting**.
- [ ] In **Handoff & history**, download the decisions, tasks and meeting backup.
- [ ] Give the two Markdown files to the development assistant for review.

Pending, deferred and needs-information items appear in the decision summary.
Only decided items generate implementation tasks. Finalized meetings retain a
snapshot of the reviewed content. Later edits can be finalized as a new snapshot.

## Working with files

With shared storage available, edits are saved automatically after a short pause.
While the app is open and you are not editing, it checks for newer shared
revisions every few seconds and loads them automatically. **Save now** and
**Load latest** remain available for manual sync.
Temporary save failures retry automatically, while the browser draft remains
available.

If another manager saves while you are editing, the app preserves your browser
draft and does not overwrite the newer shared revision. Export your draft, load
the latest version and re-enter the relevant changes. The app retains the draft
across reloads. Automatic sync requires a working connection to shared storage;
browser-only mode continues saving on this device.

**Review earlier browser workspace** lets you open a workspace saved by the
previous browser-only version. Restoring a backup replaces the working copy.
Saving that copy replaces the shared workspace, so review it carefully first.
Use **Export workspace** for a full backup, including history. A meeting backup
contains only that meeting's agenda and snapshot.

When shared storage is unavailable the app clearly labels browser-only mode.
Changes in that mode stay on the current device. Keep backups in a location
approved by the school and avoid private student data.

## Shared PostgreSQL storage

Local `npm run dev` starts an embedded PostgreSQL database under
`.data/decision-review`. Open the same Vite address in two browser windows to
try saving and loading shared revisions. The database is local to the machine.

For Vercel, connect a Neon PostgreSQL database through the Vercel Marketplace and
set its connection string as `DATABASE_URL` for the intended deployment
environment. The Vercel function creates the workspace table and seeds the
project questions on first use. Keep production and preview databases separate
when their data should differ. See [Vercel Postgres integrations](https://vercel.com/docs/postgres)
and [Neon's driver documentation](https://neon.com/docs/serverless/serverless-driver).

## Authentication and access

The app uses Firebase Authentication with Google sign-in. The shared-workspace
API verifies Firebase ID-token signatures, issuer and audience on the server,
then checks that the token contains a verified email on the exact
`maybeckhs.org` domain. Signed-out and unauthorized sessions cannot read or
save shared workspace data. Browser-only fallback is available only after the
server verifies the user's access. No Firebase service-account private key is
needed by the app.

Create a Firebase project and register a web app. In Firebase Console, enable
Google under **Authentication → Sign-in method**. Under **Authentication →
Settings → Authorized domains**, add the app's hostname, such as
`your-project.vercel.app`, plus `localhost` for local use. These are website
hostnames, not user email domains. Firebase allows the Vercel default domain;
no custom DNS domain is required.

Copy the web app's configuration into `.env` using the names in
[`.env.example`](./.env.example). `VITE_FIREBASE_PROJECT_ID` and
`FIREBASE_PROJECT_ID` must be the same project ID. `FIREBASE_ALLOWED_EMAIL_DOMAIN`
is optional and defaults to `maybeckhs.org`. The ID-token verifier uses Google's
public signing keys, so there is no server private key to create or copy.

In Vercel, set `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, and `FIREBASE_PROJECT_ID`
from that same Firebase web app. Set `FIREBASE_ALLOWED_EMAIL_DOMAIN` to
`maybeckhs.org` if you want to make the default explicit. Configure variables
for the Vercel environments you use, add each deployed hostname to Firebase's
Authorized domains, and redeploy after changing variables. The Firebase
project ID and web API key are client configuration; do not place private
credentials in `VITE_` variables.

This is an email-domain restriction, not proof of Google Workspace
organization membership. Users outside the allowed domain may be able to
complete Google sign-in, but the server denies access to shared workspace data.
If the school requires organization-level SSO or controlled account
provisioning, confirm that requirement with the school's Google Workspace
administrator before the pilot.

## AI draft format

An assistant can prepare a JSON file with version 1 and a decisions array.
The downloadable project draft file is an example derived from the project's
decision register. Recommendations and priorities are suggestions for review.
Each imported decision starts as pending.

```json
{
  "version": 1,
  "decisions": [
    {
      "id": "P04",
      "title": "Tutors per subject",
      "question": "Can a tutee have multiple tutors for one subject?",
      "category": "Matching",
      "priority": "high",
      "context": "This affects partnership limits.",
      "options": ["One tutor", "Multiple tutors", "Case-by-case review"],
      "recommendation": "Discuss one active tutor per subject.",
      "suggestedOwner": "Program lead",
      "tasks": ["Update matching rules and tests."]
    }
  ]
}
```

Priority must be `high`, `medium` or `low`. IDs use letters, numbers,
underscores and hyphens. Import adds new IDs and leaves existing reviews
unchanged. The project draft file is a snapshot of ../pending-decisions.md
and should be refreshed when that register changes.

## Development handoff

The development assistant should read both Markdown exports, implement only
decided items, update the project decision register and relevant plans, and
record tests and implementation progress. Unresolved items remain pending or
deferred. Bring results back to the next school meeting.

## Vercel deployment

Create a Vercel project for this repository and set its root directory to
`decision-review-app`. Select the Vite framework preset, `npm run build` as the
build command and `dist` as the output directory. Vercel can install the
dependencies from this folder's lockfile. The tutoring app can remain local.

Shared storage requires a configured Neon database. Add the deployed Vercel
hostname to Firebase Authentication's Authorized domains. Confirm the school's
hosting plan and data-handling requirements before using it for school records.
