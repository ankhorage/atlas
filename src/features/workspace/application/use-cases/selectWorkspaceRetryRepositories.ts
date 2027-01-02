import type { GitHubRepositoryDiscoveryRepository } from '@ankhorage/repository/github';

import type { WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/*** Retry everything a shared rate limit held back together; other failures stay individual. */
export function selectWorkspaceRetryRepositories(
  repositories: readonly GitHubRepositoryDiscoveryRepository[],
  statuses: ReadonlyMap<string, WorkspaceRepositoryLoadStatus>,
  requested: GitHubRepositoryDiscoveryRepository
): readonly GitHubRepositoryDiscoveryRepository[] {
  const isHeldBack = ({ id }: GitHubRepositoryDiscoveryRepository) =>
    statuses.get(id)?.failure?.sharedRateLimit === true;
  return isHeldBack(requested) ? repositories.filter(isHeldBack) : [requested];
}
