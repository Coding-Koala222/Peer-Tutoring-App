import type { Workspace } from './workspace';

export async function workspaceRequest(path = '', method = 'GET', body?: unknown): Promise<Workspace> {
  const response = await fetch(`/api${path || '/workspace'}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result as Workspace;
}
