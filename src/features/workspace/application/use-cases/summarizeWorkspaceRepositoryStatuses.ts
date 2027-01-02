import type { WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/***
 * Count each selected repository exactly once. Repositories held back by a shared rate limit are
 * reported as one group rather than as analyzed or individually failed repositories.
 */
export function summarizeWorkspaceRepositoryStatuses(
  statuses: readonly WorkspaceRepositoryLoadStatus[]
) {
  const rateLimited = statuses.filter(({ failure }) => failure?.sharedRateLimit === true);
  const others = statuses.filter(({ failure }) => failure?.sharedRateLimit !== true);
  const failures = others.filter(({ status }) => status === 'failed');
  const count = (expected: WorkspaceRepositoryLoadStatus['status']) =>
    others.filter(({ status }) => status === expected).length;
  const successful = count('successful');
  const cancelled = count('cancelled');
  return {
    cancelled,
    completed: cancelled + failures.length + successful,
    failed: failures.length,
    failures,
    pending: count('loading'),
    rateLimited,
    retryAfterSeconds: latestRetryAfterSeconds(rateLimited),
    selected: statuses.length,
    successful,
  };
}

/*** Keep the longest delay GitHub reported for the limited batch. */
function latestRetryAfterSeconds(
  statuses: readonly WorkspaceRepositoryLoadStatus[]
): number | undefined {
  const delays = statuses.flatMap(({ failure }) => failure?.retryAfterSeconds ?? []);
  return delays.length === 0 ? undefined : Math.max(...delays);
}
