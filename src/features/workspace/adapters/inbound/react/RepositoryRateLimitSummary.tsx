'use client';

import { Button } from '@ankhorage/zora/web/button';

import type { WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/*** Report a shared GitHub rate limit once, with one retry for every repository it held back. */
export function RepositoryRateLimitSummary({
  rateLimited,
  retryAfterSeconds,
  selected,
  onRetry,
}: {
  readonly rateLimited: readonly WorkspaceRepositoryLoadStatus[];
  readonly selected: number;
  readonly retryAfterSeconds?: number;
  readonly onRetry?: (repositoryId: string) => Promise<void>;
}) {
  const first = rateLimited.at(0);
  if (first === undefined) return null;
  return (
    <div style={{ alignItems: 'center', display: 'flex', gap: 8, paddingBlock: 4 }}>
      <span role="alert">
        GitHub rate limit reached: {rateLimited.length} of {selected} repositories were not loaded.
        {retryAfterSeconds === undefined ? '' : ` Retry after ${retryAfterSeconds} seconds.`}
      </span>
      {onRetry === undefined ? null : (
        <Button size="s" variant="outline" onPress={() => void onRetry(first.repository.id)}>
          Retry
        </Button>
      )}
    </div>
  );
}
