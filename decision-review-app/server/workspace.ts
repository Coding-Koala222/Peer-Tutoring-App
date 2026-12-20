import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { initialStore, mergeDrafts, parseDrafts, parseStore, type Store } from '../src/model.js';

export type Query = (statement: string, values?: unknown[]) => Promise<Record<string, unknown>[]>;
export interface SharedWorkspace { revision: number; store: Store }

async function seedWorkspace(): Promise<Store> {
  const drafts = JSON.parse(await readFile(resolve(process.cwd(), 'public/project-decision-drafts.json'), 'utf8'));
  return mergeDrafts(initialStore(), parseDrafts(drafts));
}

export function createWorkspaceRepository(query: Query, seed: () => Promise<Store> = seedWorkspace) {
  let initialized: Promise<void> | undefined;
  function initialize() {
    if (!initialized) initialized = (async () => {
      await query('CREATE TABLE IF NOT EXISTS decision_workspace (id text PRIMARY KEY, revision integer NOT NULL, document jsonb NOT NULL)');
      const store = await seed();
      await query('INSERT INTO decision_workspace (id, revision, document) VALUES ($1, 1, $2::jsonb) ON CONFLICT (id) DO NOTHING',
        ['school', JSON.stringify(store)]);
    })().catch((error) => { initialized = undefined; throw error; });
    return initialized;
  }
  return {
    async read(): Promise<SharedWorkspace> {
      await initialize();
      const [row] = await query('SELECT revision, document FROM decision_workspace WHERE id = $1', ['school']);
      return { revision: Number(row.revision), store: parseStore(row.document) };
    },
    async save(revision: number, value: unknown): Promise<SharedWorkspace | null> {
      const store = parseStore(value);
      await initialize();
      const [row] = await query(
        'UPDATE decision_workspace SET document = $1::jsonb, revision = revision + 1 WHERE id = $2 AND revision = $3 RETURNING revision',
        [JSON.stringify(store), 'school', revision]);
      return row ? { revision: Number(row.revision), store } : null;
    },
  };
}

export type WorkspaceRepository = ReturnType<typeof createWorkspaceRepository>;

export async function workspaceResponse(request: Request, repository: WorkspaceRepository): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    if (request.method === 'GET') return Response.json(await repository.read(), { headers });
    if (request.method !== 'PUT') return Response.json({ error: 'Method not allowed.' }, { status: 405, headers });
    let payload: { revision?: unknown; store?: unknown };
    try { payload = await request.json(); }
    catch { return Response.json({ error: 'Invalid workspace file.' }, { status: 400, headers }); }
    if (!payload || !Number.isInteger(payload.revision) || Number(payload.revision) < 1)
      return Response.json({ error: 'A workspace revision is required.' }, { status: 400, headers });
    let store: Store;
    try { store = parseStore(payload.store); }
    catch { return Response.json({ error: 'Invalid workspace file.' }, { status: 400, headers }); }
    const saved = await repository.save(Number(payload.revision), store);
    if (!saved) return Response.json({ error: 'Another workspace revision has been saved.' }, { status: 409, headers });
    return Response.json(saved, { headers });
  } catch (error) {
    console.error('Decision Review shared workspace request failed.', error);
    return Response.json({ error: 'Shared storage is currently unavailable.' }, { status: 503, headers });
  }
}
