import { requestDependencyGraphAsync } from '@/features/dependency-analysis/adapters/outbound/api/requestDependencyGraphAsync';
import { readGitHubRepositoryAuthenticationAsync } from '@/features/github-auth/adapters/inbound/next/readGitHubAuthViewAsync';
import { createWorkspaceLoadRoute } from '@/features/workspace/adapters/inbound/next/createWorkspaceLoadRoute';
import { loadAuthenticatedWorkspaceProjectSourceAsync } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

/*** Load a workspace with the current request's authorization, exactly as the served page does. */
export const GET = createWorkspaceLoadRoute(async source =>
  loadAuthenticatedWorkspaceProjectSourceAsync(
    source,
    requestDependencyGraphAsync,
    await readGitHubRepositoryAuthenticationAsync()
  )
);
