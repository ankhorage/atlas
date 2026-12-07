import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import type { WorkspaceRestoreDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';

/*** Restores a saved single-owner workspace into the shared Runtime picker state from the authorized inventory; returns whether it was restored. */
export async function restoreSavedWorkspaceAsync(
  input: RestoreSavedWorkspaceInput
): Promise<boolean> {
  const { detail, onRestored, runtime, signal } = input;
  if (!isWorkspaceSelectionSource(detail.source)) return false;
  const discovery = await executeRepositorySourceCapabilityAsync(
    { capability: 'repository.discover', input: { source: detail.source }, signal },
    runtime.stateAdapter
  );
  if (signal.aborted || !discovery.ok) return false;
  const repositories = runtime.restoreWorkspace({
    branchSelections: detail.branchSelections,
    excludedRepositoryIds: detail.excludedRepositoryIds,
    owner: detail.source,
    repositories: readDiscoveredRepositories(discovery.data),
    repositoryColors: detail.repositoryColors,
  });
  if (repositories === undefined) return false;
  onRestored();
  return true;
}

/*** Read the inventory rows from the Runtime discovery result without trusting its shape. */
function readDiscoveredRepositories(data: unknown): unknown {
  return isRecord(data) ? data.repositories : undefined;
}

/*** Narrow serializable values to records before field reads. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface RestoreSavedWorkspaceInput {
  readonly detail: WorkspaceRestoreDetail;
  /** Runs once the picker state is replaced; default branches are then initialized by Runtime state. */
  readonly onRestored: () => void;
  readonly runtime: Pick<
    ReturnType<typeof createRepositorySourceRuntime>,
    'restoreWorkspace' | 'stateAdapter'
  >;
  readonly signal: AbortSignal;
}
