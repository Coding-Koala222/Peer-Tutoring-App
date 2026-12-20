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
The production output is in `dist/`.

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

- [ ] Open **Decision library** to see the questions from the project register.
  The app adds missing project questions automatically.
- [ ] Choose **Import AI drafts** and select the downloaded or AI-prepared JSON.
  Existing IDs are kept unchanged.
- [ ] Review each question, adjust proposed tasks and add it to the agenda.
- [ ] Open **Meeting agenda** and enter the meeting title and date.
- [ ] Record outcomes, owners, notes and follow-up dates during discussion.
- [ ] Mark an item **Decided** only after school staff approve the outcome.
- [ ] Confirm approval and select **Finalize meeting**.
- [ ] In **Meeting history**, download the decisions, tasks and meeting backup.
- [ ] Give the two Markdown files to the development assistant for review.

Pending, deferred and needs-information items appear in the decision summary.
Only decided items generate implementation tasks. Finalized meetings retain a
snapshot of the reviewed content. Later edits can be finalized as a new snapshot.

## Working with files

The workspace is saved in the current browser on the current device. Staff
devices do not share changes. Use **Export workspace** for a full backup,
including history. **Restore backup** replaces the current workspace after
confirmation. A meeting backup contains only that meeting's agenda and snapshot.
Keep backups in a location approved by the school and avoid private student data.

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

This version uses browser-local storage and file exchange. It does not include
shared editing or a hosted database. Confirm the school's hosting plan and
data-handling requirements before using it for school records.
