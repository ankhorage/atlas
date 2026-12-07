import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import type { WorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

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
  await restoreBranchOptionsAsync(input, repositories);
  return true;
}

/*** Reload the branch choices only for repositories whose saved branch the restored picker must display. */
async function restoreBranchOptionsAsync(
  { detail, runtime, signal }: RestoreSavedWorkspaceInput,
  repositories: readonly WorkspaceRepositoryOption[]
): Promise<void> {
  const excluded = new Set(detail.excludedRepositoryIds);
  const saved = repositories.filter(
    repository =>
      detail.branchSelections[repository.id] !== undefined && !excluded.has(repository.id)
  );
  await Promise.all(
    saved.map(async repository => {
      const result = await executeRepositorySourceCapabilityAsync(
        { capability: 'repository.branches', input: { url: repository.url }, signal },
        runtime.stateAdapter
      );
      if (signal.aborted || !result.ok || !isRecord(result.data)) return;
      const branches = result.data.branches;
      if (!Array.isArray(branches)) return;
      void runtime.stateAdapter.set(
        ['repositorySource', 'branches', repository.id, 'options'],
        branches
          .filter((branch): branch is string => typeof branch === 'string')
          .map(branch => ({ label: branch, value: branch }))
      );
    })
  );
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
  readonly detail: WorkspaceOpenDetail;
  /** Runs once the picker state is replaced, before any optional branch choices are loaded. */
  readonly onRestored: () => void;
  readonly runtime: Pick<
    ReturnType<typeof createRepositorySourceRuntime>,
    'restoreWorkspace' | 'stateAdapter'
  >;
  readonly signal: AbortSignal;
}
