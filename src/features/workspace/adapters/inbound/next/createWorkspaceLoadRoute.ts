import { readWorkspaceRequest } from '@/features/workspace/application/use-cases/readWorkspaceRequest';
import type { WorkspaceProjectSourceResult } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

/***
 * Serve the credential-free workspace that the server-rendered page receives for the same address, to
 * an application that has no server render.
 */
export function createWorkspaceLoadRoute(
  loadAsync: (source: string | undefined, request: Request) => Promise<WorkspaceProjectSourceResult>
) {
  return async function GET(request: Request): Promise<Response> {
    const query = new URL(request.url).searchParams;
    const { loadSource } = readWorkspaceRequest({
      example: query.get('example') ?? undefined,
      repositories: query.get('repositories') ?? undefined,
      source: query.get('source') ?? undefined,
    });
    try {
      return Response.json(await loadAsync(loadSource, request), {
        headers: { 'cache-control': 'private, no-store' },
      });
    } catch {
      return Response.json(
        { error: 'Unable to load the workspace.' },
        { headers: { 'cache-control': 'private, no-store' }, status: 500 }
      );
    }
  };
}
