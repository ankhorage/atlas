import { describe, expect, it } from '@artiphishle/testosterone';

import { diagnoseWorkspaceRepositoryOperationAsync } from '@/features/workspace/application/use-cases/diagnoseWorkspaceRepositoryOperationAsync';
import { selectWorkspaceRetryRepositories } from '@/features/workspace/application/use-cases/selectWorkspaceRetryRepositories';
import { summarizeWorkspaceRepositoryStatuses } from '@/features/workspace/application/use-cases/summarizeWorkspaceRepositoryStatuses';
import {
  loadWorkspaceRepositoryBatchAsync,
  type WorkspaceRuntimeState,
} from '@/features/workspace/composition/loadWorkspaceRepositoryBatchAsync';
import type { RepositoryAnalysis } from '@/types/workspace';

const repositories = Array.from({ length: 12 }, (_, index) => ({
  id: String(index),
  name: `repository-${index}`,
  owner: 'owner',
})) as unknown as WorkspaceRuntimeState['repositories'];

const analysis = {
  analysis: {},
  files: {},
  language: {},
} as unknown as RepositoryAnalysis;

function createWorkspace(): WorkspaceRuntimeState {
  return {
    active: true,
    authorizationScope: 'anonymous',
    entries: new Map(),
    generation: 0,
    repositories,
    source: 'owner',
    statuses: new Map(),
  };
}

/** Run a batch whose repository "1" fails while the other in-flight requests honor cancellation. */
async function loadFailingBatchAsync(failure: Record<string, unknown>, onlyCancellable: boolean) {
  const started: string[] = [];
  const workspace = createWorkspace();
  let snapshots = 0;
  // Composing the graph needs real analyses, so no successful entry is retained for the result.
  await loadWorkspaceRepositoryBatchAsync(
    workspace,
    repositories,
    'runtime',
    (repository, signal) => {
      started.push(repository.id);
      return diagnoseWorkspaceRepositoryOperationAsync('correlation', 'revision', async () => {
        await Promise.resolve();
        if (repository.id === '1') throw Object.assign(new Error('failed'), failure);
        if (!onlyCancellable) throw new Error('independent');
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        if (signal?.aborted) throw Object.assign(new Error('cancelled'), { code: 'cancelled' });
        throw new Error('independent');
      });
    },
    undefined,
    () => {
      snapshots += 1;
    }
  );
  const statuses = [...workspace.statuses.values()];
  return { snapshots, started, summary: summarizeWorkspaceRepositoryStatuses(statuses) };
}

describe('[loadWorkspaceRepositoryBatchAsync]', () => {
  it('stops dispatching a batch when GitHub reports its shared rate limit', async () => {
    const result = await loadFailingBatchAsync(
      { code: 'rate-limited', retryAfterMilliseconds: 60_000 },
      true
    );

    expect(result.started).toEqual(['0', '1', '2', '3']);
    expect(result.summary.rateLimited.length).toBe(12);
    expect(result.summary.failures).toEqual([]);
    expect(result.summary.pending).toBe(0);
    expect(result.summary.completed).toBe(0);
    expect(result.summary.retryAfterSeconds).toBe(60);
    expect(result.snapshots).toBe(1);
  });

  it('keeps analyzing the batch after failures that are not a shared rate limit', async () => {
    for (const failure of [{ status: 403 }, { status: 404 }]) {
      const result = await loadFailingBatchAsync(failure, false);

      expect(result.started.length).toBe(12);
      expect(result.summary.rateLimited).toEqual([]);
      expect(result.summary.failed).toBe(12);
    }
  });
});

describe('[summarizeWorkspaceRepositoryStatuses]', () => {
  it('counts retained successes apart from the rate-limited group', () => {
    const summary = summarizeWorkspaceRepositoryStatuses(
      repositories.slice(0, 6).map((repository, index) => ({
        repository,
        status: index < 4 ? ('successful' as const) : ('failed' as const),
        ...(index < 4
          ? {}
          : { failure: { category: 'primary-rate-limit' as const, sharedRateLimit: true } }),
      }))
    );

    expect(summary.successful).toBe(4);
    expect(summary.completed).toBe(4);
    expect(summary.failed).toBe(0);
    expect(summary.rateLimited.length).toBe(2);
  });
});

describe('[selectWorkspaceRetryRepositories]', () => {
  it('retries the whole rate-limited group but keeps other failures individual', () => {
    const limited = { category: 'rate-limited' as const, sharedRateLimit: true as const };
    const statuses = new Map(
      repositories.slice(0, 3).map((repository, index) => [
        repository.id,
        {
          repository,
          status: 'failed' as const,
          failure: index === 0 ? { category: 'parsing' as const } : limited,
        },
      ])
    );
    const select = (index: number) =>
      selectWorkspaceRetryRepositories(repositories, statuses, repositories[index]).map(
        ({ id }) => id
      );

    expect(select(0)).toEqual(['0']);
    expect(select(2)).toEqual(['1', '2']);
  });
});
