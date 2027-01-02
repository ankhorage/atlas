import type { GitHubRepositoryDiscoveryRepository } from '@ankhorage/repository/github';

import { createWorkspaceRateLimitGuard } from '@/features/workspace/application/use-cases/createWorkspaceRateLimitGuard';
import type { WorkspaceRepositoryRuntimeResult } from '@/features/workspace/composition/composeWorkspaceRepositoryRuntimeResult';
import { composeWorkspaceRepositoryRuntimeResult } from '@/features/workspace/composition/composeWorkspaceRepositoryRuntimeResult';
import { createWorkspaceRepositoryStatus } from '@/features/workspace/composition/createWorkspaceRepositoryStatus';
import { settleBoundedAsync } from '@/features/workspace/utils/settleBoundedAsync';
import type { RepositoryAnalysis, WorkspaceRepositoryLoadStatus } from '@/types/workspace';

export interface WorkspaceRuntimeState {
  active: boolean;
  readonly authorizationScope: string;
  readonly entries: Map<string, RepositoryAnalysis>;
  generation: number;
  repositories: readonly GitHubRepositoryDiscoveryRepository[];
  readonly source: string;
  readonly statuses: Map<string, WorkspaceRepositoryLoadStatus>;
  abortController?: AbortController;
}

export type WorkspaceRepositoryProgress = (
  result: WorkspaceRepositoryRuntimeResult
) => Promise<void> | void;

/*** Load one bounded batch and retain only credential-free workspace analysis results. */
export async function loadWorkspaceRepositoryBatchAsync(
  workspace: WorkspaceRuntimeState,
  repositories: readonly GitHubRepositoryDiscoveryRepository[],
  runtimeId: string,
  analyzeAsync: (
    repository: GitHubRepositoryDiscoveryRepository,
    signal?: AbortSignal
  ) => Promise<RepositoryAnalysis>,
  signal?: AbortSignal,
  onProgress?: WorkspaceRepositoryProgress
): Promise<WorkspaceRepositoryRuntimeResult> {
  const generation = workspace.generation + 1;
  workspace.generation = generation;
  for (const repository of repositories)
    workspace.statuses.set(repository.id, createWorkspaceRepositoryStatus(repository, 'loading'));
  await publishWorkspaceProgress(workspace, runtimeId, generation, onProgress);
  const rateLimit = createWorkspaceRateLimitGuard(signal);
  await settleBoundedAsync(
    repositories,
    4,
    analyzeAsync,
    rateLimit.signal,
    async (repository, outcome) => {
      if (workspace.generation !== generation) return;
      if (outcome.status === 'fulfilled') workspace.entries.set(repository.id, outcome.value);
      workspace.statuses.set(
        repository.id,
        rateLimit.apply(createSettledStatus(repository, outcome))
      );
      // A tripped limit settles the rest of the batch at once; the final result reports it.
      if (!rateLimit.isTripped())
        await publishWorkspaceProgress(workspace, runtimeId, generation, onProgress);
    }
  );
  if (workspace.generation !== generation)
    throw new DOMException('A newer workspace operation superseded this one.', 'AbortError');
  return composeWorkspaceRepositoryRuntimeResult({
    entries: workspace.entries,
    repositories: workspace.repositories,
    runtimeId,
    source: workspace.source,
    statuses: workspace.statuses,
  });
}

/*** Publish a complete credential-free snapshot after each observable repository state transition. */
async function publishWorkspaceProgress(
  workspace: WorkspaceRuntimeState,
  runtimeId: string,
  generation: number,
  onProgress: undefined | WorkspaceRepositoryProgress
): Promise<void> {
  if (workspace.generation !== generation) return;
  await onProgress?.(
    composeWorkspaceRepositoryRuntimeResult({
      entries: workspace.entries,
      repositories: workspace.repositories,
      runtimeId,
      source: workspace.source,
      statuses: workspace.statuses,
    })
  );
}

/*** Translate one settled analysis into its credential-free repository status. */
function createSettledStatus(
  repository: GitHubRepositoryDiscoveryRepository,
  outcome: PromiseSettledResult<RepositoryAnalysis>
): WorkspaceRepositoryLoadStatus {
  if (outcome.status === 'fulfilled')
    return createWorkspaceRepositoryStatus(repository, 'successful');
  const status = isCancellation(outcome.reason) ? 'cancelled' : 'failed';
  return createWorkspaceRepositoryStatus(repository, status, outcome.reason);
}

/*** Keep deliberate cancellation distinct from a failed repository materialization. */
function isCancellation(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && error.name === 'AbortError';
}
