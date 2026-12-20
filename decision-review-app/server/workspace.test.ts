import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET, PUT } from '../api/workspace.js';
import { createWorkspaceRepository, workspaceResponse, type WorkspaceRepository } from './workspace.js';
import { initialStore } from '../src/model.js';

const db = new PGlite();
let repository: WorkspaceRepository;
beforeAll(() => {
  repository = createWorkspaceRepository(
    async (statement, values = []) => (await db.query(statement, values)).rows as Record<string, unknown>[],
    async () => initialStore(),
  );
});
afterAll(async () => { await db.close(); });

describe('shared workspace', () => {
  it('requires authentication for both API methods', async () => {
    const get = await GET(new Request('https://decision.example/api/workspace'));
    const put = await PUT(new Request('https://decision.example/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: 1, store: initialStore() }),
    }));
    expect(get.status).toBe(401);
    expect(put.status).toBe(401);
  });

  it('initializes once and rejects stale saves', async () => {
    const first = await repository.read();
    const other = await repository.read();
    expect(other.revision).toBe(first.revision);
    first.store.meeting.title = 'School review';
    const saved = await repository.save(first.revision, first.store);
    expect(saved?.revision).toBe(first.revision + 1);
    expect(await repository.save(other.revision, other.store)).toBeNull();
    expect((await repository.read()).store.meeting.title).toBe('School review');
  });
  it('returns a conflict for a stale revision and rejects invalid files', async () => {
    const current = await repository.read();
    const put = (body: unknown) => workspaceResponse(new Request('http://localhost/api/workspace', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }), repository);
    expect((await put({ revision: current.revision - 1, store: current.store })).status).toBe(409);
    expect((await put({ revision: current.revision, store: {} })).status).toBe(400);
    expect((await workspaceResponse(new Request('http://localhost/api/workspace'), repository)).status).toBe(200);
  });
});
