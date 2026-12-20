# Phase 6 — Optional feature review

## Available for demonstration

Open **Program preview** in any role view. The preview uses the active fictional
partnerships and one illustrative completed session per partnership. Its changes
live in the current app's memory and disappear on reload. Reset preview clears
all preview entries. These entries do not change the schedule or database.

The example workflows let a Project Manager mark sample attendance and a
fictional tutee enter a short goal, choose a check-in response and select a
partnership feedback option. Other role views can see the example outcomes.
These choices are proposals for discussion. They have no school approval.
Use fictional examples only.

## Decisions before implementation for the program

| Feature | School review needed | Work after a decision |
| --- | --- | --- |
| Attendance | Decide who records actual attendance, which statuses are needed, how absences and corrections work, and whether attendance is required. | Add a record per session, agreed entry and correction views, reporting if needed, and tests for each outcome. |
| Goals | Decide who writes and reviews goals, whether goals belong to a subject or partnership, and when to archive them. | Add the agreed goal lifecycle and views with tests for edits and completion. |
| Check-ins | Decide who answers, when prompts appear, whether responses are optional and who follows up. | Add the agreed prompts and review workflow with tests for submission and follow-up. |
| Partnership feedback | Decide who can submit feedback, who reviews it, whether it is shared with the pairing, and how concerns are handled. | Build the agreed feedback and review workflow with tests for each review outcome. |

For every selected feature, the school also needs to decide what information is
necessary, who may see it, how long it is retained and who handles corrections.
Record priorities and decisions in [pending-decisions.md](pending-decisions.md).
Keep unselected features deferred. The existing attendance confirmation indicates
intent to attend and does not establish actual attendance.
