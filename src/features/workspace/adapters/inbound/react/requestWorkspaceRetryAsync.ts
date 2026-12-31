import type { LiveWorkspace } from '@/features/workspace/adapters/inbound/react/createWorkspaceSelectionController';
import type { WorkspaceLoadResult, WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/*** Request one server-owned repository retry while preserving the live React workspace and selections. */
export async function requestWorkspaceRetryAsync(
  runtimeId: string | undefined,
  repositoryId: string,
  projectName: string,
  latestRetry: { current: number },
  setLiveWorkspace: (value: ((current: LiveWorkspace) => LiveWorkspace) | LiveWorkspace) => void
): Promise<void> {
  if (runtimeId === undefined) throw new Error('The workspace runtime is unavailable.');
  const requestId = ++latestRetry.current;
  const response = await fetch('/api/workspace/retry', {
    body: JSON.stringify({ repositoryId, runtimeId }),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  });
  if (!response.ok) throw new Error('Unable to retry repository.');
  const result: unknown = await response.json();
  if (!isWorkspaceRetryResult(result))
    throw new Error('The repository retry returned an invalid workspace.');
  if (requestId !== latestRetry.current) return;
  // A retry that finishes after another workspace became active must not replace it.
  setLiveWorkspace(current =>
    current.runtimeId === runtimeId
      ? {
          projectName,
          repositoryStatuses: result.repositoryStatuses,
          runtimeId: result.runtimeId,
          selection: current.selection,
          workspace: result.workspace,
        }
      : current
  );
}

/*** Narrow the transport response before it replaces the active browser workspace state. */
function isWorkspaceRetryResult(value: unknown): value is {
  readonly repositoryStatuses: readonly WorkspaceRepositoryLoadStatus[];
  readonly runtimeId: string;
  readonly workspace: WorkspaceLoadResult;
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'runtimeId' in value &&
    typeof value.runtimeId === 'string' &&
    'workspace' in value &&
    'repositoryStatuses' in value &&
    Array.isArray(value.repositoryStatuses)
  );
}
