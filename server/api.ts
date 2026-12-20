import express from 'express';
import { randomUUID } from 'node:crypto';
import { addDays, programDate } from '../src/modules/availability/calendar';
import { validateWindows } from '../src/modules/availability/types';
import { approveMatch, type MatchRequest } from '../src/modules/matching/engine';
import { programSettings } from '../src/modules/program/settings';
import { bookingError } from '../src/modules/scheduling/booking';
import { recurrenceStarts, shiftWeeks } from '../src/modules/scheduling/recurrence';
import { unavailableForSession } from '../src/modules/availability/unavailable';
import { openDatabase } from './database';
import { initialize, lockParticipants, readWorkspace, seed } from './repository';
import type { SqlConnection } from './database';
import type { Workspace } from '../src/data/workspace';

class RequestError extends Error {}
function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RequestError(message);
}
function validDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}
function futureDate(value: unknown): value is string {
  return validDate(value) && Date.parse(value) > Date.now();
}

async function bookingParticipants(tx: SqlConnection, workspace: Workspace, partnershipId: string) {
  const partnership = workspace.partnerships.find((p) => p.id === partnershipId && p.status === 'active');
  requireValue(partnership, 'Choose an active partnership.');
  await lockParticipants(tx, [partnership.tutorId, partnership.tuteeId]);
}
function checkBooking(workspace: Workspace, id: string, startsAt: string, duration: number, excludeId?: string) {
  const error = bookingError(id, startsAt, duration, { ...workspace, timeZone: programSettings.timeZone }, excludeId);
  requireValue(!error, error || 'Invalid booking.');
}

export async function createApi() {
  const db = await openDatabase();
  await initialize(db);
  const app = express();
  app.use(express.json());
  const demoResetAvailable = db.embedded && process.env.NODE_ENV !== 'production';
  const snapshot = async () => ({ ...await readWorkspace(db), demoResetAvailable });
  app.get('/api/workspace', async (_req, res) => { res.json(await snapshot()); });
  const mutate = (action: (body: any, params: Record<string, string>, tx: SqlConnection) => Promise<void>) =>
    async (req: express.Request, res: express.Response, next: express.NextFunction) => {
      try {
        await db.transaction((tx) => action(req.body ?? {}, req.params as Record<string, string>, tx));
        res.json(await snapshot());
      } catch (error) { next(error); }
    };

  app.patch('/api/people/:id/availability', mutate(async (body, params, tx) => {
    requireValue(Array.isArray(body.availability) && Array.isArray(body.exceptions), 'Provide weekly windows and date exceptions.');
    const windows = body.availability as { weekday: number; start: string; end: string }[];
    const exceptions = body.exceptions as { date: string; windows: { start: string; end: string }[] }[];
    requireValue(windows.every((w) => Number.isInteger(w.weekday) && w.weekday >= 0 && w.weekday <= 6) &&
      !validateWindows(windows), 'Weekly windows must have valid days and times.');
    requireValue(exceptions.every((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
      Array.isArray(e.windows) && !validateWindows(e.windows)) &&
      new Set(exceptions.map((e) => e.date)).size === exceptions.length, 'Check date exceptions and their times.');
    const noOverlap = (list: { start: string; end: string }[]) => {
      const sorted = [...list].sort((a, b) => a.start.localeCompare(b.start));
      return sorted.every((w, i) => i === 0 || sorted[i - 1].end <= w.start);
    };
    requireValue(Array.from({ length: 7 }, (_, day) => day).every((day) => noOverlap(windows.filter((w) => w.weekday === day))) &&
      exceptions.every((e) => noOverlap(e.windows)), 'Windows on the same day must not overlap.');
    const found = await tx.query('SELECT id FROM people WHERE id = $1 FOR UPDATE', [params.id]);
    requireValue(found.rows.length, 'Participant not found.');
    await tx.query('UPDATE people SET availability = $1, exceptions = $2 WHERE id = $3',
      [JSON.stringify(windows), JSON.stringify(exceptions), params.id]);
  }));

  app.post('/api/partnerships', mutate(async (body, _params, tx) => {
    const request = body.request as MatchRequest;
    requireValue(request && typeof request.tuteeId === 'string' && typeof request.subject === 'string', 'Choose a subject request.');
    await lockParticipants(tx, [request.tuteeId, body.tutorId]);
    const workspace = await readWorkspace(tx);
    const partnership = approveMatch(request, body.tutorId, {
      ...workspace, timeZone: programSettings.timeZone, durationMinutes: programSettings.sessionDurationMinutes,
      startDate: addDays(programDate(new Date(), programSettings.timeZone), 1), days: 14,
    }, randomUUID());
    requireValue(partnership, 'This match is no longer available. Review the suggestions.');
    await tx.query('INSERT INTO partnerships VALUES ($1,$2,$3,$4,$5)',
      [partnership.id, partnership.tutorId, partnership.tuteeId, partnership.subject, partnership.status]);
  }));

  app.post('/api/sessions', mutate(async (body, _params, tx) => {
    requireValue(typeof body.partnershipId === 'string' && futureDate(body.startsAt), 'Choose a partnership and a future start time.');
    await bookingParticipants(tx, await readWorkspace(tx), body.partnershipId);
    const workspace = await readWorkspace(tx);
    checkBooking(workspace, body.partnershipId, body.startsAt, body.durationMinutes);
    await tx.query('INSERT INTO sessions (id,partnership_id,starts_at,duration_minutes,location,status) VALUES ($1,$2,$3,$4,$5,$6)',
      [randomUUID(), body.partnershipId, new Date(body.startsAt).toISOString(), body.durationMinutes,
        String(body.location || 'To be confirmed').slice(0, 120), 'scheduled']);
  }));

  app.patch('/api/sessions/:id', mutate(async (body, params, tx) => {
    let workspace = await readWorkspace(tx);
    let session = workspace.sessions.find((s) => s.id === params.id);
    requireValue(session, 'Session not found.');
    await bookingParticipants(tx, workspace, session.partnershipId);
    workspace = await readWorkspace(tx);
    session = workspace.sessions.find((s) => s.id === params.id)!;
    requireValue(session.status !== 'cancelled', 'This session has been cancelled.');
    if (body.status === 'cancelled') {
      await tx.query("UPDATE sessions SET status = 'cancelled', is_exception = (series_id IS NOT NULL) WHERE id = $1", [params.id]);
      await tx.query('UPDATE session_responses SET attendance = NULL WHERE session_id = $1', [params.id]);
      return;
    }
    requireValue(futureDate(body.startsAt), 'Choose a future start time.');
    const duration = body.durationMinutes ?? session.durationMinutes;
    checkBooking(workspace, session.partnershipId, body.startsAt, duration, session.id);
    await tx.query('UPDATE sessions SET starts_at = $1, duration_minutes = $2, location = $3, is_exception = (series_id IS NOT NULL) WHERE id = $4',
      [new Date(body.startsAt).toISOString(), duration, String(body.location || session.location).slice(0, 120), session.id]);
    await tx.query('UPDATE session_responses SET attendance = NULL WHERE session_id = $1', [session.id]);
  }));

  app.post('/api/series', mutate(async (body, _params, tx) => {
    requireValue(typeof body.partnershipId === 'string' && futureDate(body.startsAt), 'Choose a partnership and future start.');
    await bookingParticipants(tx, await readWorkspace(tx), body.partnershipId);
    const workspace = await readWorkspace(tx);
    let starts: string[];
    try { starts = recurrenceStarts(body.startsAt, body.intervalWeeks, body.count, programSettings.timeZone); }
    catch (error) { throw new RequestError(error instanceof Error ? error.message : 'Invalid recurrence.'); }
    const seriesId = randomUUID();
    for (const startsAt of starts) {
      checkBooking(workspace, body.partnershipId, startsAt, body.durationMinutes);
      workspace.sessions.push({ id: randomUUID(), partnershipId: body.partnershipId, startsAt,
        durationMinutes: body.durationMinutes, location: String(body.location || 'To be confirmed').slice(0, 120) });
    }
    await tx.query('INSERT INTO session_series VALUES ($1,$2,$3)', [seriesId, body.partnershipId, body.intervalWeeks]);
    for (const [index, session] of workspace.sessions.slice(-starts.length).entries()) {
      await tx.query(`INSERT INTO sessions (id,partnership_id,starts_at,duration_minutes,location,status,series_id,occurrence_index)
        VALUES ($1,$2,$3,$4,$5,'scheduled',$6,$7)`,
      [session.id, session.partnershipId, session.startsAt, session.durationMinutes, session.location, seriesId, index]);
    }
  }));

  app.patch('/api/series/:id', mutate(async (body, params, tx) => {
    let workspace = await readWorkspace(tx);
    const series = workspace.series.find((s) => s.id === params.id);
    const anchor = workspace.sessions.find((s) => s.id === body.fromSessionId && s.seriesId === params.id);
    requireValue(series && anchor && anchor.occurrenceIndex !== undefined, 'Choose a series occurrence.');
    await bookingParticipants(tx, workspace, series.partnershipId);
    workspace = await readWorkspace(tx);
    const remaining = workspace.sessions.filter((s) => s.seriesId === series.id &&
      (s.occurrenceIndex ?? -1) >= anchor.occurrenceIndex! && s.status !== 'cancelled' && Date.parse(s.startsAt) > Date.now());
    if (body.action === 'cancel') {
      for (const session of remaining) {
        await tx.query("UPDATE sessions SET status = 'cancelled' WHERE id = $1", [session.id]);
        await tx.query('UPDATE session_responses SET attendance = NULL WHERE session_id = $1', [session.id]);
      }
      return;
    }
    requireValue(futureDate(body.startsAt) && !anchor.isException, 'Choose a future start for a regular occurrence.');
    const changing = remaining.filter((s) => !s.isException);
    requireValue(changing.some((s) => s.id === anchor.id), 'This occurrence can no longer be changed.');
    const ids = new Set(changing.map((s) => s.id));
    const check = { ...workspace, sessions: workspace.sessions.filter((s) => !ids.has(s.id)) };
    const updates = changing.map((session) => {
      let startsAt: string;
      try { startsAt = shiftWeeks(body.startsAt, (session.occurrenceIndex! - anchor.occurrenceIndex!) * series.intervalWeeks, programSettings.timeZone); }
      catch { throw new RequestError('A recurrence falls in a skipped local time.'); }
      checkBooking(check, series.partnershipId, startsAt, body.durationMinutes);
      const updated = { ...session, startsAt, durationMinutes: body.durationMinutes, location: String(body.location || session.location).slice(0, 120) };
      check.sessions.push(updated);
      return updated;
    });
    for (const session of updates) {
      await tx.query('UPDATE sessions SET starts_at = $1, duration_minutes = $2, location = $3 WHERE id = $4',
        [session.startsAt, session.durationMinutes, session.location, session.id]);
      await tx.query('UPDATE session_responses SET attendance = NULL WHERE session_id = $1', [session.id]);
    }
  }));

  app.post('/api/sessions/:id/respond', mutate(async (body, params, tx) => {
    let workspace = await readWorkspace(tx);
    const session = workspace.sessions.find((s) => s.id === params.id && s.status !== 'cancelled');
    requireValue(session && futureDate(session.startsAt), 'Choose an upcoming session.');
    const partnership = workspace.partnerships.find((p) => p.id === session.partnershipId)!;
    const person = workspace.people.find((p) => p.id === body.personId && p.active);
    requireValue(person, 'Choose a participant.');
    requireValue(['attend', 'unavailable', 'meet'].includes(body.action), 'Choose a session response.');
    requireValue([partnership.tutorId, partnership.tuteeId].includes(person.id) ||
      (body.action === 'meet' && person.roles.includes('project-manager')), 'This response does not apply to the selected participant.');
    await lockParticipants(tx, [partnership.tutorId, partnership.tuteeId, person.id]);
    workspace = await readWorkspace(tx);
    const current = workspace.sessions.find((s) => s.id === session.id)!;
    requireValue(current.status !== 'cancelled' && futureDate(current.startsAt), 'This session is no longer upcoming.');
    if (body.action === 'unavailable') {
      const latest = workspace.people.find((p) => p.id === person.id)!;
      let exceptions;
      try { exceptions = unavailableForSession(latest, current.startsAt, current.durationMinutes, programSettings.timeZone); }
      catch (error) { throw new RequestError(error instanceof Error ? error.message : 'Could not update availability.'); }
      await tx.query('UPDATE people SET exceptions = $1 WHERE id = $2', [JSON.stringify(exceptions), person.id]);
    }
    const attendance = body.action === 'attend' ? 'attending' : body.action === 'unavailable' ? 'unavailable' : null;
    await tx.query(`INSERT INTO session_responses (session_id,person_id,attendance,meet_requested) VALUES ($1,$2,$3,$4)
      ON CONFLICT (session_id,person_id) DO UPDATE SET
      attendance = COALESCE(EXCLUDED.attendance, session_responses.attendance),
      meet_requested = session_responses.meet_requested OR EXCLUDED.meet_requested`,
    [session.id, person.id, attendance, body.action === 'meet']);
  }));

  app.patch('/api/sessions/:id/meeting', mutate(async (body, params, tx) => {
    let url: URL;
    try { url = new URL(body.url); } catch { throw new RequestError('Enter a Google Meet link.'); }
    requireValue(url.protocol === 'https:' && url.hostname === 'meet.google.com' && url.pathname.length > 1,
      'Enter a Google Meet link.');
    const found = await tx.query('SELECT id FROM sessions WHERE id = $1', [params.id]);
    requireValue(found.rows.length, 'Session not found.');
    await tx.query('UPDATE sessions SET meeting_url = $1 WHERE id = $2', [url.toString(), params.id]);
  }));

  app.patch('/api/people/:id/reminders', mutate(async (body, params, tx) => {
    requireValue(body.minutes === null || [5, 15, 30, 60, 120].includes(body.minutes), 'Choose a supported reminder time.');
    const found = await tx.query('SELECT id FROM people WHERE id = $1', [params.id]);
    requireValue(found.rows.length, 'Participant not found.');
    await tx.query(`INSERT INTO reminder_preferences (person_id,minutes_before) VALUES ($1,$2)
      ON CONFLICT (person_id) DO UPDATE SET minutes_before = EXCLUDED.minutes_before`, [params.id, body.minutes]);
  }));

  app.post('/api/change-requests', mutate(async (body, _params, tx) => {
    let workspace = await readWorkspace(tx);
    const session = workspace.sessions.find((s) => s.id === body.sessionId && s.status !== 'cancelled');
    requireValue(session, 'Choose a scheduled session.');
    const partnership = workspace.partnerships.find((p) => p.id === session.partnershipId)!;
    await lockParticipants(tx, [partnership.tutorId, partnership.tuteeId]);
    workspace = await readWorkspace(tx);
    requireValue(workspace.sessions.some((s) => s.id === session.id && s.status !== 'cancelled'), 'This session was cancelled.');
    requireValue([partnership.tutorId, partnership.tuteeId].includes(body.personId), 'Only a session participant can request a change.');
    requireValue(body.kind === 'cancel' || (body.kind === 'reschedule' && futureDate(body.startsAt)), 'Choose a valid change request.');
    if (body.kind === 'reschedule') checkBooking(workspace, session.partnershipId, body.startsAt, session.durationMinutes, session.id);
    requireValue(!workspace.changeRequests.some((r) => r.sessionId === session.id && r.personId === body.personId && r.status === 'pending'),
      'A change request is already pending for this session.');
    await tx.query('INSERT INTO change_requests VALUES ($1,$2,$3,$4,$5,$6)',
      [randomUUID(), session.id, body.personId, body.kind, body.kind === 'reschedule' ? new Date(body.startsAt).toISOString() : null, 'pending']);
  }));

  app.patch('/api/change-requests/:id', mutate(async (body, params, tx) => {
    await tx.query('SELECT id FROM change_requests WHERE id = $1 FOR UPDATE', [params.id]);
    let workspace = await readWorkspace(tx);
    const request = workspace.changeRequests.find((r) => r.id === params.id && r.status === 'pending');
    requireValue(request && ['approved', 'declined'].includes(body.status), 'Choose a pending request and a decision.');
    if (body.status === 'approved') {
      const session = workspace.sessions.find((s) => s.id === request.sessionId)!;
      await bookingParticipants(tx, workspace, session.partnershipId);
      workspace = await readWorkspace(tx);
      const current = workspace.sessions.find((s) => s.id === session.id)!;
      requireValue(current.status !== 'cancelled', 'This session has already been cancelled.');
      if (request.kind === 'cancel') await tx.query("UPDATE sessions SET status = 'cancelled', is_exception = (series_id IS NOT NULL) WHERE id = $1", [session.id]);
      else {
        requireValue(futureDate(request.startsAt), 'The requested time is no longer in the future.');
        checkBooking(workspace, session.partnershipId, request.startsAt, current.durationMinutes, current.id);
        await tx.query('UPDATE sessions SET starts_at = $1, is_exception = (series_id IS NOT NULL) WHERE id = $2', [request.startsAt, session.id]);
      }
      await tx.query('UPDATE session_responses SET attendance = NULL WHERE session_id = $1', [session.id]);
    }
    await tx.query('UPDATE change_requests SET status = $1 WHERE id = $2', [body.status, request.id]);
  }));

  if (demoResetAvailable) {
    app.post('/api/demo/reset', mutate(async (_body, _params, tx) => {
      for (const table of ['session_responses', 'change_requests', 'sessions', 'session_series', 'reminder_preferences', 'partnerships', 'people']) await tx.query(`DELETE FROM ${table}`);
      await seed(tx);
    }));
  }
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof RequestError) res.status(400).json({ error: error.message });
    else { console.error(error); res.status(500).json({ error: 'The operation could not be completed.' }); }
  });
  return { app, close: () => db.close() };
}
