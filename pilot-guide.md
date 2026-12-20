# Maybeck peer tutoring — pilot checklist

Use this guide to walk through the app with fictional profiles. Check off each
task as you finish it. Write down questions as you go and bring them to the
school team for review.

## Before you start

- Install Node.js 22 or newer if needed.
- Open a terminal in the project folder and run `npm install`.
- Run `npm run dev` and open the address shown in the terminal.

- [ ] Choose a fictional participant and find the **View as** menu.
- [ ] Review the [pending decisions](pending-decisions.md) with the school team.

Keep real student information out of the prototype. The profile selector is for
demonstrations. See the [README](README.md) for setup and reset instructions.

## Try the Project Manager workflow

- [ ] Open **Matching** and review a waiting tutee’s subject and suggested tutors.
- [ ] Approve a fictional partnership and find it under **Partnerships**.
- [ ] Open **Schedule**, choose **Schedule session**, and select an available time.
- [ ] Try a recurring session and review the dates before saving.
- [ ] Review a participant’s change request and approve or decline it.
- [ ] Check that the schedule reflects the result.

## Try the Tutor and Tutee views

- [ ] Select the assigned fictional tutor and open the **Tutor** view.
- [ ] Check the tutor’s partnerships and upcoming sessions.
- [ ] Confirm attendance or request a new time for a session.
- [ ] Select the fictional tutee and open the **Tutee** view.
- [ ] Check the matching session and try updating availability.

## Explore optional features

- [ ] Open **Program preview** and try sample attendance, goals, check-ins and
  partnership feedback in the relevant views.
- [ ] Discuss which features would help the school and who would use them.

Preview entries are temporary and disappear on reload. School decisions are
needed before these become permanent program features.

## Check the experience

- [ ] Navigate using the keyboard and check that focus is visible.
- [ ] Try a narrow screen and open and close the navigation menu.
- [ ] Look for clear labels, helpful empty states and understandable errors.
- [ ] Try a calendar download or inspect the Google Calendar draft.

Saving a Google Calendar draft can create an external event. Use a demonstration
account only with school approval. Calendar imports and drafts do not synchronize
later changes. Reminders appear while the app is open.

## Wrap up

- [ ] Note each issue’s scenario, expected result and actual result.
- [ ] Record suggested improvements without student names or private information.
- [ ] Add school decisions to [pending-decisions.md](pending-decisions.md).
- [ ] Identify the school scheduling contact and technical support contact.
- [ ] Run `npm run check` if you are reviewing the development build.

Private session access, automatic calendar sending and school pilot approval
remain pending. Hosted deployment verification is also outstanding.
