import { createWorkspaceBranchesRoute } from '@/features/workspace/adapters/inbound/next/createWorkspaceBranchesRoute';

import { discoverFixtureWorkspaceBranchesAsync } from '../../../../../fixtureWorkspace';

/** Return fixture branches through the production branch-discovery transport contract. */
export const GET = createWorkspaceBranchesRoute((source, repositoryId) =>
  discoverFixtureWorkspaceBranchesAsync(source, repositoryId)
);
