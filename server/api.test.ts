import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApi } from './api';
import type { Workspace } from '../src/data/workspace';
import { addDays, programDate } from '../src/modules/availability/calendar';
import { availableStarts, bookingError } from '../src/modules/scheduling/booking';
import { programSettings } from '../src/modules/program/settings';
import { recurrenceStarts } from '../src/modules/scheduling/recurrence';

describe('database-backed scheduling', () => {
  let api: Awaited<ReturnType<typeof createApi>>;
  let server: Server;
  let base: string;
  const zone = programSettings.timeZone;
  async function request(path: string, method = 'GET', body?: unknown) {
    const response = await fetch(base + '/api' + path, {
      method, headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() as Workspace & { error?: string } };
  }
  beforeAll(async () => {
    vi.stubEnv('DEMO_DATABASE_PATH', 'memory://');
    vi.stubEnv('DATABASE_URL', '');
    api = await createApi();
    server = api.app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }, 60000);
  afterAll(async () => {
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    if (api) await api.close();
    vi.unstubAllEnvs();
  });

  it('serializes bookings, supports rescheduling and reviews cancellation requests', async () => {
    const initial = (await request('/workspace')).data;
    expect(initial.people.length).toBeGreaterThan(0);
    const context = { ...initial, timeZone: zone };
    const tomorrow = addDays(programDate(new Date(), zone), 1);
    const days = Array.from({ length: 14 }, (_, i) => addDays(tomorrow, i));
    const starts = days.flatMap((day) => availableStarts('p1', day, 45, context));
    expect(starts.length).toBeGreaterThan(1);
    const body = { partnershipId: 'p1', startsAt: starts[0], durationMinutes: 45, location: 'Test room' };
    const results = await Promise.all([request('/sessions', 'POST', body), request('/sessions', 'POST', body)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    const saved = (await request('/workspace')).data;
    const session = saved.sessions.find((s) => s.startsAt === starts[0] && s.location === 'Test room')!;
    expect(session).toBeTruthy();
    expect(bookingError('p1', starts[0], 45, { ...saved, timeZone: zone })).toBeTruthy();
    const next = days.flatMap((day) => availableStarts('p1', day, 45, { ...saved, timeZone: zone }, session.id))
      .find((start) => start !== starts[0])!;
    expect((await request('/sessions/' + session.id, 'PATCH', { startsAt: next })).status).toBe(200);
    expect((await request('/change-requests', 'POST', { sessionId: session.id, personId: 'jordan', kind: 'cancel' })).status).toBe(200);
    const requested = (await request('/workspace')).data;
    const change = requested.changeRequests.find((r) => r.sessionId === session.id)!;
    const reviewed = await request('/change-requests/' + change.id, 'PATCH', { status: 'approved' });
    expect(reviewed.status).toBe(200);
    expect(reviewed.data.sessions.find((s) => s.id === session.id)?.status).toBe('cancelled');
    expect((await request('/sessions', 'POST', body)).status).toBe(200);
  }, 60000);

  it('creates atomic recurring series, preserves exceptions and saves reminder preferences', async () => {
    const workspace = (await request('/workspace')).data;
    const context = { ...workspace, timeZone: zone };
    const tomorrow = addDays(programDate(new Date(), zone), 1);
    const starts = Array.from({ length: 14 }, (_, i) => addDays(tomorrow, i))
      .flatMap((day) => availableStarts('p1', day, 45, context));
    const start = starts.find((s) => recurrenceStarts(s, 1, 3, zone)
      .every((time) => !bookingError('p1', time, 45, context)))!;
    expect(start).toBeTruthy();
    const body = { partnershipId: 'p1', startsAt: start, durationMinutes: 45, location: 'Series room', intervalWeeks: 1, count: 3 };
    const created = await request('/series', 'POST', body);
    expect(created.status).toBe(200);
    const series = created.data.series.at(-1)!;
    const occurrences = created.data.sessions.filter((s) => s.seriesId === series.id).sort((a, b) => a.occurrenceIndex! - b.occurrenceIndex!);
    expect(occurrences).toHaveLength(3);
    const duplicate = await request('/series', 'POST', body);
    expect(duplicate.status).toBe(400);
    expect((await request('/sessions/' + occurrences[1].id, 'PATCH', { status: 'cancelled' })).status).toBe(200);
    const updated = await request('/series/' + series.id, 'PATCH', {
      fromSessionId: occurrences[0].id, startsAt: start, durationMinutes: 45, location: 'Updated room',
    });
    expect(updated.status).toBe(200);
    expect(updated.data.sessions.find((s) => s.id === occurrences[1].id)?.status).toBe('cancelled');
    expect(updated.data.sessions.find((s) => s.id === occurrences[2].id)?.location).toBe('Updated room');
    expect((await request('/series/' + series.id, 'PATCH', { fromSessionId: occurrences[2].id, action: 'cancel' })).status).toBe(200);
    const prefs = await request('/people/jordan/reminders', 'PATCH', { minutes: 30 });
    expect(prefs.data.reminderPreferences.jordan).toBe(30);
  }, 60000);

  it('records attendance, Meet requests and a participant’s unavailable time', async () => {
    const response = await request('/sessions/s1/respond', 'POST', { personId: 'jordan', action: 'attend' });
    expect(response.status).toBe(200);
    expect(response.data.sessionResponses.find((r) => r.sessionId === 's1' && r.personId === 'jordan')?.attendance).toBe('attending');
    const meet = await request('/sessions/s1/respond', 'POST', { personId: 'maya', action: 'meet' });
    expect(meet.status).toBe(200);
    expect(meet.data.sessionResponses.some((r) => r.sessionId === 's1' && r.meetRequested)).toBe(true);
    const unavailable = await request('/sessions/s1/respond', 'POST', { personId: 'jordan', action: 'unavailable' });
    expect(unavailable.status).toBe(200);
    expect(unavailable.data.people.find((p) => p.id === 'jordan')?.exceptions.length).toBeGreaterThan(0);
    const link = await request('/sessions/s1/meeting', 'PATCH', { url: 'https://meet.google.com/abc-defg-hij' });
    expect(link.status).toBe(200);
    expect(link.data.sessions.find((s) => s.id === 's1')?.meetingUrl).toBe('https://meet.google.com/abc-defg-hij');
  }, 60000);
});
