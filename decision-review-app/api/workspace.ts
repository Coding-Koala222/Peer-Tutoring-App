import { neon } from '@neondatabase/serverless';
import { authorizeWorkspaceRequest, markWorkspaceAccessGranted } from '../server/auth.js';
import { createWorkspaceRepository, workspaceResponse, type WorkspaceRepository } from '../server/workspace.js';

let repository: WorkspaceRepository | undefined;
function getRepository() {
  if (!process.env.DATABASE_URL) return undefined;
  if (!repository) {
    const sql = neon(process.env.DATABASE_URL);
    repository = createWorkspaceRepository(async (statement, values = []) => await sql.query(statement, values));
  }
  return repository;
}

async function handle(request: Request) {
  const accessFailure = await authorizeWorkspaceRequest(request);
  if (accessFailure) return accessFailure;
  let db: WorkspaceRepository | undefined;
  try {
    db = getRepository();
  } catch (error) {
    console.error('Decision Review database client initialization failed.', error);
    return markWorkspaceAccessGranted(Response.json(
      { error: 'Shared storage is not configured correctly.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    ));
  }
  if (!db) return markWorkspaceAccessGranted(Response.json(
    { error: 'Shared storage is not configured.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  ));
  return markWorkspaceAccessGranted(await workspaceResponse(request, db));
}
export const GET = handle;
export const PUT = handle;
