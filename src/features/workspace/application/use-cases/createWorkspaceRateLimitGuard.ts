import type { WorkspaceRepositoryFailure, WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/***
 * Stop one repository batch once GitHub confirms a rate limit that all of its requests share.
 * The guard's signal prevents queued work from starting and cancels in-flight GitHub requests.
 */
export function createWorkspaceRateLimitGuard(signal: AbortSignal | undefined) {
  const limit = new AbortController();
  return {
    signal: signal === undefined ? limit.signal : AbortSignal.any([signal, limit.signal]),
    isTripped: () => limit.signal.aborted,
    apply: (status: WorkspaceRepositoryLoadStatus): WorkspaceRepositoryLoadStatus => {
      const { failure } = status;
      if (failure === undefined || signal?.aborted) return status;
      if (isGitHubRateLimit(failure)) {
        limit.abort(new SharedRateLimitAbort(failure));
        return { ...status, failure: { ...failure, sharedRateLimit: true } };
      }
      const reason: unknown = limit.signal.reason;
      return reason instanceof SharedRateLimitAbort && failure.category === 'cancelled'
        ? notLoadedStatus(status, reason.failure)
        : status;
    },
  };
}

/*** Accept only throttling observed at a GitHub request boundary, never local or ambiguous failures. */
function isGitHubRateLimit({ category, stage }: WorkspaceRepositoryFailure): boolean {
  if (stage !== 'revision' && stage !== 'materialization') return false;
  return (
    category === 'primary-rate-limit' ||
    category === 'rate-limited' ||
    category === 'secondary-rate-limit'
  );
}

/*** Describe an unattempted or interrupted repository without inventing a request of its own. */
function notLoadedStatus(
  { repository }: WorkspaceRepositoryLoadStatus,
  { category, retryAfterSeconds }: WorkspaceRepositoryFailure
): WorkspaceRepositoryLoadStatus {
  return {
    repository,
    status: 'failed',
    description: 'Not loaded because the GitHub rate limit was reached.',
    failure: {
      category,
      sharedRateLimit: true,
      ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
    },
  };
}

/*** Carry the triggering limit to the work that the guard cancels. */
class SharedRateLimitAbort extends DOMException {
  public constructor(readonly failure: WorkspaceRepositoryFailure) {
    super('The shared GitHub rate limit was reached.', 'AbortError');
  }
}
