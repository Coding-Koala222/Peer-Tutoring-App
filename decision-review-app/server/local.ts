import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import type { Plugin, ViteDevServer } from 'vite';
import { authorizeWorkspaceRequest, markWorkspaceAccessGranted } from './auth.js';
import { createWorkspaceRepository, workspaceResponse, type WorkspaceRepository } from './workspace.js';

function attachWorkspaceMiddleware(server: Pick<ViteDevServer, 'middlewares'>, getRepository: () => Promise<WorkspaceRepository>) {
  server.middlewares.use('/api/workspace', async (req, res) => {
    try {
      const host = req.headers.host ?? 'localhost:5174';
      const url = `http://${host}/api/workspace`;
      const headers = new Headers();
      const authorization = req.headers.authorization;
      if (typeof authorization === 'string') headers.set('Authorization', authorization);
      const accessFailure = await authorizeWorkspaceRequest(new Request(url, {
        method: req.method,
        headers,
      }));
      if (accessFailure) {
        res.writeHead(accessFailure.status, Object.fromEntries(accessFailure.headers.entries()));
        res.end(await accessFailure.text());
        return;
      }
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks).toString('utf8');
      const request = new Request(url, {
        method: req.method,
        headers,
        ...(body ? { body } : {}),
      });
      const response = markWorkspaceAccessGranted(await workspaceResponse(request, await getRepository()));
      res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
      res.end(await response.text());
    } catch {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Local shared storage is unavailable.' }));
    }
  });
}

export function localWorkspace(): Plugin {
  let repository: Promise<WorkspaceRepository> | undefined;
  function getRepository() {
    if (!repository) repository = (async () => {
      const directory = resolve(process.cwd(), '.data');
      await mkdir(directory, { recursive: true });
      const db = new PGlite(resolve(directory, 'decision-review'));
      return createWorkspaceRepository(async (statement, values = []) => (await db.query(statement, values)).rows as Record<string, unknown>[]);
    })().catch((error) => { repository = undefined; throw error; });
    return repository;
  }
  return {
    name: 'local-decision-workspace',
    configureServer(server) { attachWorkspaceMiddleware(server, getRepository); },
    configurePreviewServer(server) { attachWorkspaceMiddleware(server, getRepository); },
  };
}
