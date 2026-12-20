import { people, partnerships, sessions } from '../src/data/fixtures';
import type { Workspace } from '../src/data/workspace';
import type { Database, SqlConnection } from './database';

const migrations = [
  `CREATE TABLE IF NOT EXISTS people (
    id text PRIMARY KEY, name text NOT NULL, roles jsonb NOT NULL, offers jsonb NOT NULL,
    needs jsonb NOT NULL, availability jsonb NOT NULL, exceptions jsonb NOT NULL,
    active boolean NOT NULL, color text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS partnerships (
    id text PRIMARY KEY, tutor_id text NOT NULL REFERENCES people(id),
    tutee_id text NOT NULL REFERENCES people(id), subject text NOT NULL, status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id text PRIMARY KEY, partnership_id text NOT NULL REFERENCES partnerships(id),
    starts_at text NOT NULL, duration_minutes integer NOT NULL, location text NOT NULL,
    status text NOT NULL DEFAULT 'scheduled'
  )`,
  `CREATE TABLE IF NOT EXISTS change_requests (
    id text PRIMARY KEY, session_id text NOT NULL REFERENCES sessions(id),
    person_id text NOT NULL REFERENCES people(id), kind text NOT NULL, starts_at text,
    status text NOT NULL DEFAULT 'pending'
  )`,
  'CREATE TABLE IF NOT EXISTS app_metadata (key text PRIMARY KEY, value text NOT NULL)',
];
const calendarMigration = [
  `CREATE TABLE session_series (
    id text PRIMARY KEY, partnership_id text NOT NULL REFERENCES partnerships(id), interval_weeks integer NOT NULL
  )`,
  'ALTER TABLE sessions ADD COLUMN series_id text REFERENCES session_series(id)',
  'ALTER TABLE sessions ADD COLUMN occurrence_index integer',
  'ALTER TABLE sessions ADD COLUMN is_exception boolean NOT NULL DEFAULT false',
  `CREATE TABLE reminder_preferences (
    person_id text PRIMARY KEY REFERENCES people(id), minutes_before integer
  )`,
];
const responseMigration = [
  'ALTER TABLE sessions ADD COLUMN meeting_url text',
  `CREATE TABLE session_responses (
    session_id text NOT NULL REFERENCES sessions(id), person_id text NOT NULL REFERENCES people(id),
    attendance text, meet_requested boolean NOT NULL DEFAULT false, PRIMARY KEY (session_id, person_id)
  )`,
];

export async function seed(connection: SqlConnection) {
  for (const p of people) {
    await connection.query('INSERT INTO people VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [p.id, p.name, JSON.stringify(p.roles), JSON.stringify(p.offers), JSON.stringify(p.needs),
        JSON.stringify(p.availability), JSON.stringify(p.exceptions), p.active, p.color]);
  }
  for (const p of partnerships)
    await connection.query('INSERT INTO partnerships VALUES ($1,$2,$3,$4,$5)', [p.id, p.tutorId, p.tuteeId, p.subject, p.status]);
  for (const s of sessions)
    await connection.query('INSERT INTO sessions (id,partnership_id,starts_at,duration_minutes,location,status) VALUES ($1,$2,$3,$4,$5,$6)',
      [s.id, s.partnershipId, s.startsAt, s.durationMinutes, s.location, 'scheduled']);
}

export async function initialize(db: Database) {
  await db.transaction(async (tx) => {
    await tx.query('CREATE TABLE IF NOT EXISTS schema_migrations (version integer PRIMARY KEY)');
    const applied = await tx.query('SELECT version FROM schema_migrations WHERE version = 1');
    if (!applied.rows.length) {
      for (const sql of migrations) await tx.query(sql);
      await tx.query('INSERT INTO schema_migrations VALUES (1)');
    }
    const calendarApplied = await tx.query('SELECT version FROM schema_migrations WHERE version = 2');
    if (!calendarApplied.rows.length) {
      for (const sql of calendarMigration) await tx.query(sql);
      await tx.query('INSERT INTO schema_migrations VALUES (2)');
    }
    const responsesApplied = await tx.query('SELECT version FROM schema_migrations WHERE version = 3');
    if (!responsesApplied.rows.length) {
      for (const sql of responseMigration) await tx.query(sql);
      await tx.query('INSERT INTO schema_migrations VALUES (3)');
    }
    const marker = await tx.query("SELECT value FROM app_metadata WHERE key = 'seeded'");
    if (!marker.rows.length) {
      await seed(tx);
      await tx.query("INSERT INTO app_metadata VALUES ('seeded','1')");
    }
  });
}

export async function readWorkspace(db: SqlConnection): Promise<Workspace> {
  const [peopleRows, partnershipRows, sessionRows, requestRows, seriesRows, reminderRows, responseRows] = await Promise.all([
    db.query('SELECT * FROM people ORDER BY id'),
    db.query('SELECT * FROM partnerships ORDER BY id'),
    db.query('SELECT * FROM sessions ORDER BY starts_at'),
    db.query('SELECT * FROM change_requests ORDER BY id'),
    db.query('SELECT * FROM session_series ORDER BY id'),
    db.query('SELECT * FROM reminder_preferences'),
    db.query('SELECT * FROM session_responses'),
  ]);
  return {
    people: peopleRows.rows.map((p) => ({
      id: p.id, name: p.name, roles: p.roles, offers: p.offers, needs: p.needs,
      availability: p.availability, exceptions: p.exceptions, active: p.active, color: p.color,
    })),
    partnerships: partnershipRows.rows.map((p) => ({
      id: p.id, tutorId: p.tutor_id, tuteeId: p.tutee_id, subject: p.subject, status: p.status,
    })),
    sessions: sessionRows.rows.map((s) => ({
      id: s.id, partnershipId: s.partnership_id, startsAt: s.starts_at,
      durationMinutes: s.duration_minutes, location: s.location, status: s.status,
      seriesId: s.series_id ?? undefined, occurrenceIndex: s.occurrence_index ?? undefined, isException: s.is_exception,
      meetingUrl: s.meeting_url ?? undefined,
    })),
    changeRequests: requestRows.rows.map((r) => ({
      id: r.id, sessionId: r.session_id, personId: r.person_id, kind: r.kind,
      startsAt: r.starts_at ?? undefined, status: r.status,
    })),
    series: seriesRows.rows.map((s) => ({ id: s.id, partnershipId: s.partnership_id, intervalWeeks: s.interval_weeks })),
    reminderPreferences: Object.fromEntries(reminderRows.rows.map((r) => [r.person_id, r.minutes_before])),
    sessionResponses: responseRows.rows.map((r) => ({
      sessionId: r.session_id, personId: r.person_id, attendance: r.attendance, meetRequested: r.meet_requested,
    })),
  };
}

// Lock both people in a consistent order before checking or changing bookings.
export async function lockParticipants(tx: SqlConnection, ids: string[]) {
  await tx.query('SELECT id FROM people WHERE id = ANY($1::text[]) ORDER BY id FOR UPDATE', [[...new Set(ids)].sort()]);
}
