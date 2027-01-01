import { createWorkspaceLoadRoute } from '@/features/workspace/adapters/inbound/next/createWorkspaceLoadRoute';

import { loadFixtureWorkspaceAsync } from '../../../../../fixtureWorkspace';

/*** Load fixture workspaces through the production load transport contract. */
export const GET = createWorkspaceLoadRoute(loadFixtureWorkspaceAsync);
